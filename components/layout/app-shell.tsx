"use client";

import { useState } from "react";

import { ChatView } from "@/components/chat/chat-view";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useChat } from "@/hooks/use-chat";
import { useDemoStatus } from "@/hooks/use-demo-status";
import { DICTS } from "@/lib/i18n";

export function AppShell() {
  const chat = useChat();
  const { summary, health, state } = useDemoStatus();
  const [menuOpen, setMenuOpen] = useState(false);
  const t = DICTS[chat.uiLanguage];

  const sidebarProps = {
    t,
    lang: chat.uiLanguage,
    summary,
    state,
    busy: chat.loading,
    onNewConversation: () => {
      chat.reset();
      setMenuOpen(false);
    },
    onAsk: (q: string) => {
      setMenuOpen(false);
      void chat.send(q);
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
          state={state}
          health={health}
        />
        <ChatView chat={chat} customerName={summary?.customer.customer_name ?? t.demoCustomer} />
      </main>
    </div>
  );
}
