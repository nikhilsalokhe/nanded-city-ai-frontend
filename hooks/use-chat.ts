"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { DICTS } from "@/lib/i18n";
import {
  ApiError,
  deleteConversation as apiDelete,
  editMessage as apiEdit,
  getConversation,
  listConversations,
  sendChat,
  sendFeedback,
} from "@/services/api";
import type {
  ChatMessage,
  ConversationSummary,
  LanguageCode,
  LanguageSetting,
  StoredMessage,
} from "@/types/chat";

const MAX_LENGTH = 1000;
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const LAST_CONVERSATION = "nc_last_conversation";

function errorText(err: unknown, lang: LanguageCode): string {
  const d = DICTS[lang];
  if (err instanceof ApiError) {
    if (err.kind === "timeout") return d.errTimeout;
    if (err.kind === "rate_limit") return err.message || d.errRate;
    if (err.kind === "validation" && err.message) return err.message;
    if (err.kind === "network") return d.errNetwork;
    if (err.kind === "unauthorized") return d.errUnauthorized;
    if (err.kind === "not_found") return d.errNotFound;
  }
  return d.errServer;
}

function fromStored(m: StoredMessage): ChatMessage {
  return {
    id: m.id,
    serverId: m.id,
    role: m.role,
    content: m.content,
    createdAt: m.created_at ? Date.parse(m.created_at) : Date.now(),
    editedAt: m.edited_at ? Date.parse(m.edited_at) : null,
    language: m.language ?? undefined,
    romanized: m.romanized,
    source: m.source ?? undefined,
    blocks: m.blocks,
    feedback: m.feedback ?? null,
  };
}

/** One conversation stored on the server; the backend keeps its context ("it", "the second one"). */
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [languageSetting, setLanguageSetting] = useState<LanguageSetting>("auto");
  const [conversationLanguage, setConversationLanguage] = useState<LanguageCode | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [lastReply, setLastReply] = useState<ChatMessage | null>(null);
  const inFlight = useRef(false);
  const idRef = useRef<string | null>(null);
  idRef.current = conversationId;

  const uiLanguage: LanguageCode = languageSetting !== "auto" ? languageSetting : (conversationLanguage ?? "en");

  const refreshList = useCallback(async () => {
    try {
      setConversations((await listConversations()).conversations);
    } catch {
      /* the list is optional */
    }
  }, []);

  const open = useCallback(async (id: string) => {
    if (inFlight.current) return;
    try {
      const conv = await getConversation(id);
      setConversationId(conv.id);
      setMessages(conv.messages.map(fromStored));
      const lastLang = [...conv.messages].reverse().find((m) => m.role === "assistant")?.language ?? null;
      setConversationLanguage(lastLang);
      sessionStorage.setItem(LAST_CONVERSATION, conv.id);
    } catch {
      sessionStorage.removeItem(LAST_CONVERSATION);
    }
  }, []);

  useEffect(() => {
    void refreshList();
    const last = typeof window !== "undefined" ? sessionStorage.getItem(LAST_CONVERSATION) : null;
    if (last) void open(last);
  }, [refreshList, open]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, MAX_LENGTH);
      if (!text || inFlight.current) return false;
      inFlight.current = true;
      setLoading(true);
      const tempId = uid();
      setMessages((prev) => [
        ...prev.filter((m) => !m.error),
        { id: tempId, role: "user", content: text, createdAt: Date.now(), pending: true },
      ]);
      try {
        const res = await sendChat({
          message: text,
          language: languageSetting,
          previous_language: conversationLanguage,
          conversation_id: idRef.current,
        });
        setConversationId(res.conversation_id);
        sessionStorage.setItem(LAST_CONVERSATION, res.conversation_id);
        setConversationLanguage(res.language);
        const reply = fromStored(res.assistant_message);
        setMessages((prev) => [...prev.map((m) => (m.id === tempId ? fromStored(res.user_message) : m)), reply]);
        setLastReply(reply);
        void refreshList();
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          { id: uid(), role: "assistant", content: errorText(err, uiLanguage), createdAt: Date.now(), error: true, retryOf: text },
        ]);
      } finally {
        inFlight.current = false;
        setLoading(false);
      }
      return true;
    },
    [languageSetting, conversationLanguage, uiLanguage, refreshList],
  );

  /** Replace a sent question; the server answers it again and drops the turns that followed it. */
  const edit = useCallback(
    async (message: ChatMessage, raw: string) => {
      const text = raw.trim().slice(0, MAX_LENGTH);
      const cid = idRef.current;
      if (!text || !cid || !message.serverId || inFlight.current) return false;
      inFlight.current = true;
      setLoading(true);
      // Show the edit at once and hide the answers that belonged to the old question.
      setMessages((prev) => {
        const i = prev.findIndex((m) => m.id === message.id);
        return i < 0 ? prev : [...prev.slice(0, i), { ...prev[i], content: text, editedAt: Date.now() }];
      });
      try {
        const conv = await apiEdit(cid, message.serverId, {
          content: text,
          language: languageSetting,
          previous_language: conversationLanguage,
        });
        const next = conv.messages.map(fromStored);
        setMessages(next);
        const reply = next[next.length - 1];
        if (reply?.language) setConversationLanguage(reply.language);
        if (reply?.role === "assistant") setLastReply(reply);
        void refreshList();
        return true;
      } catch (err) {
        await open(cid); // restore the stored state
        setMessages((prev) => [
          ...prev,
          { id: uid(), role: "assistant", content: errorText(err, uiLanguage), createdAt: Date.now(), error: true },
        ]);
        return false;
      } finally {
        inFlight.current = false;
        setLoading(false);
      }
    },
    [languageSetting, conversationLanguage, uiLanguage, refreshList, open],
  );

  /** Mark an answer helpful / not helpful (shown at once; restored if the server refuses). */
  const rate = useCallback(async (message: ChatMessage, helpful: boolean) => {
    const cid = idRef.current;
    if (!cid || !message.serverId) return;
    const value = helpful ? "helpful" : "unhelpful";
    const before = message.feedback ?? null;
    const set = (feedback: ChatMessage["feedback"]) =>
      setMessages((prev) => prev.map((m) => (m.id === message.id ? { ...m, feedback } : m)));
    set(value);
    try {
      await sendFeedback(cid, message.serverId, helpful);
    } catch {
      set(before);
    }
  }, []);

  const retry = useCallback(
    (message: ChatMessage) => {
      if (!message.retryOf) return;
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === message.id);
        return idx > 0 ? prev.slice(0, idx - 1) : prev.filter((m) => m.id !== message.id);
      });
      void send(message.retryOf);
    },
    [send],
  );

  /** New conversation: created on the server with the first message. */
  const reset = useCallback(() => {
    if (inFlight.current) return;
    setMessages([]);
    setConversationId(null);
    setConversationLanguage(null);
    sessionStorage.removeItem(LAST_CONVERSATION);
  }, []);

  const remove = useCallback(
    async (id: string) => {
      try {
        await apiDelete(id);
      } catch {
        /* already gone */
      }
      if (idRef.current === id) reset();
      void refreshList();
    },
    [refreshList, reset],
  );

  return {
    messages,
    loading,
    send,
    edit,
    rate,
    retry,
    reset,
    open,
    remove,
    conversations,
    conversationId,
    lastReply,
    languageSetting,
    setLanguageSetting,
    conversationLanguage,
    uiLanguage,
    maxLength: MAX_LENGTH,
  };
}

export type ChatController = ReturnType<typeof useChat>;
