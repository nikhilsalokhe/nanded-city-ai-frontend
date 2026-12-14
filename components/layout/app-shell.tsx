"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ChatView } from "@/components/chat/chat-view";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useChat } from "@/hooks/use-chat";
import { useSession } from "@/hooks/use-session";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { DICTS } from "@/lib/i18n";

export function AppShell() {
  const chat = useChat();
  const session = useSession(chat.uiLanguage);
  const tts = useSpeechSynthesis();
  const [menuOpen, setMenuOpen] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const t = DICTS[chat.uiLanguage];

  // Voice conversation: read each new reply aloud (only while voice mode is on).
  const spoken = useRef<string | null>(null);
  useEffect(() => {
    const reply = chat.lastReply;
    if (!voiceMode || !reply || reply.error || spoken.current === reply.id) return;
    spoken.current = reply.id;
    tts.speak(reply.id, reply.content, reply.language ?? chat.uiLanguage);
  }, [chat.lastReply, voiceMode, tts, chat.uiLanguage]);

  const changeVoiceMode = useCallback(
    (on: boolean) => {
      setVoiceMode(on);
      if (!on) tts.stop();
      else spoken.current = chat.lastReply?.id ?? null; // don't read an old reply when switching on
    },
    [tts, chat.lastReply],
  );

  // Never talk over the customer: stop reading when the microphone starts.
  const onListeningChange = useCallback(
    (listening: boolean) => {
      if (listening) tts.stop();
    },
    [tts],
  );

  const close = () => setMenuOpen(false);
  const sidebarProps = {
    t,
    lang: chat.uiLanguage,
    profile: session.profile,
    me: session.me,
    state: session.state,
    busy: chat.loading,
    conversations: chat.conversations,
    activeConversation: chat.conversationId,
    onNewConversation: () => {
      tts.stop();
      chat.reset();
      close();
    },
    onOpenConversation: (id: string) => {
      tts.stop();
      void chat.open(id);
      close();
    },
    onDeleteConversation: (id: string) => void chat.remove(id),
    onAsk: (q: string) => {
      close();
      void chat.send(q);
    },
    onLogout: () => {
      tts.stop();
      void session.logout();
    },
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-page">
      <div className="hidden w-[280px] shrink-0 border-r border-line lg:block">
        <AppSidebar {...sidebarProps} />
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-[86%] max-w-[300px] gap-0 p-0" showCloseButton>
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <AppSidebar {...sidebarProps} />
        </SheetContent>
      </Sheet>

      <main className="relative flex min-w-0 flex-1 flex-col">
        <div className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-[420px]" aria-hidden />
        <TopNav
          t={t}
          language={chat.languageSetting}
          onLanguageChange={chat.setLanguageSetting}
          onOpenMenu={() => setMenuOpen(true)}
          state={session.state}
          health={session.health}
        />
        <ChatView
          chat={chat}
          customerName={session.me?.customer.customer_name ?? "…"}
          speech={tts}
          voiceMode={voiceMode}
          onVoiceModeChange={changeVoiceMode}
          onListeningChange={onListeningChange}
        />
      </main>
    </div>
  );
}
