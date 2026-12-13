"use client";

import { useCallback, useRef, useState } from "react";

import { DICTS } from "@/lib/i18n";
import { ApiError, sendChat } from "@/services/api";
import type { ChatMessage, LanguageCode, LanguageSetting } from "@/types/chat";

const MAX_LENGTH = 1000;
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function errorText(err: unknown, lang: LanguageCode): string {
  const d = DICTS[lang];
  if (err instanceof ApiError) {
    if (err.kind === "timeout") return d.errTimeout;
    if (err.kind === "rate_limit") return d.errRate;
    if (err.kind === "validation" && err.message) return err.message;
    if (err.kind === "network") return d.errNetwork;
  }
  return d.errServer;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [languageSetting, setLanguageSetting] = useState<LanguageSetting>("auto");
  const [conversationLanguage, setConversationLanguage] = useState<LanguageCode | null>(null);
  const inFlight = useRef(false);
  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;

  /** Language used for interface labels: explicit choice, else the language of the conversation. */
  const uiLanguage: LanguageCode =
    languageSetting !== "auto" ? languageSetting : (conversationLanguage ?? "en");

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, MAX_LENGTH);
      if (!text || inFlight.current) return false;
      inFlight.current = true;
      setLoading(true);

      const history = messagesRef.current
        .filter((m) => !m.error)
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));

      const userMessage: ChatMessage = { id: uid(), role: "user", content: text, createdAt: Date.now() };
      setMessages((prev) => [...prev.filter((m) => !m.error), userMessage]);

      try {
        const res = await sendChat({
          message: text,
          language: languageSetting,
          previous_language: conversationLanguage,
          history,
        });
        setConversationLanguage(res.language);
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            content: res.answer,
            createdAt: Date.now(),
            language: res.language,
            romanized: res.romanized,
            source: res.source,
            blocks: res.blocks,
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: uid(),
            role: "assistant",
            content: errorText(err, uiLanguage),
            createdAt: Date.now(),
            error: true,
            retryOf: text,
          },
        ]);
      } finally {
        inFlight.current = false;
        setLoading(false);
      }
      return true;
    },
    [languageSetting, conversationLanguage, uiLanguage],
  );

  const retry = useCallback(
    (message: ChatMessage) => {
      if (!message.retryOf) return;
      // Drop the failed exchange, then resend the original question.
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === message.id);
        return idx > 0 ? prev.slice(0, idx - 1) : prev.filter((m) => m.id !== message.id);
      });
      void send(message.retryOf);
    },
    [send],
  );

  const reset = useCallback(() => {
    if (inFlight.current) return;
    setMessages([]);
    setConversationLanguage(null);
  }, []);

  return {
    messages,
    loading,
    send,
    retry,
    reset,
    languageSetting,
    setLanguageSetting,
    conversationLanguage,
    uiLanguage,
    maxLength: MAX_LENGTH,
  };
}

export type ChatController = ReturnType<typeof useChat>;
