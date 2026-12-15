"use client";

import { AnimatePresence } from "framer-motion";
import { useEffect, useRef } from "react";

import { Composer } from "@/components/chat/composer";
import { MessageBubble, TypingIndicator, type SpeechControls } from "@/components/chat/message-bubble";
import { Welcome } from "@/components/chat/welcome";
import type { ChatController } from "@/hooks/use-chat";
import { DICTS } from "@/lib/i18n";

export function ChatView({
  chat,
  customerName,
  speech,
  voiceMode,
  onVoiceModeChange,
  onListeningChange,
}: {
  chat: ChatController;
  customerName: string;
  speech: SpeechControls;
  voiceMode: boolean;
  onVoiceModeChange: (on: boolean) => void;
  onListeningChange: (listening: boolean) => void;
}) {
  const t = DICTS[chat.uiLanguage];
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat.messages.length, chat.loading]);

  const ask = (q: string) => void chat.send(q);
  const empty = chat.messages.length === 0;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
          {empty ? (
            <Welcome t={t} lang={chat.uiLanguage} customerName={customerName} onAsk={ask} disabled={chat.loading} />
          ) : (
            chat.messages.map((m) => (
              <MessageBubble
                key={m.id}
                message={m}
                uiLanguage={chat.uiLanguage}
                onAsk={ask}
                onRetry={chat.retry}
                onEdit={chat.edit}
                onRate={chat.rate}
                busy={chat.loading}
                speech={speech}
              />
            ))
          )}
          <AnimatePresence>{chat.loading && <TypingIndicator label={t.thinking} />}</AnimatePresence>
          <div ref={bottomRef} className="h-1" />
        </div>
      </div>

      <div className="relative bg-gradient-to-t from-page via-page to-page/0 px-4 pb-4 pt-2 sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <Composer
            t={t}
            loading={chat.loading}
            onSend={chat.send}
            maxLength={chat.maxLength}
            languageSetting={chat.languageSetting}
            conversationLanguage={chat.conversationLanguage}
            voiceMode={voiceMode}
            onVoiceModeChange={onVoiceModeChange}
            onListeningChange={onListeningChange}
          />
          <p className="mt-2 text-center text-[11px] leading-snug text-subtle">{t.footer}</p>
        </div>
      </div>
    </div>
  );
}
