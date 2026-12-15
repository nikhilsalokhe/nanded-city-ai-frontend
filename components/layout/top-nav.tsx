"use client";

import { ChevronRight, Menu } from "lucide-react";

import { LanguageSelector } from "@/components/layout/language-selector";
import type { ServiceState } from "@/hooks/use-session";
import type { Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { HealthStatus, LanguageSetting } from "@/types/chat";

export function TopNav({
  t,
  language,
  onLanguageChange,
  onOpenMenu,
  state,
  health,
}: {
  t: Dict;
  language: LanguageSetting;
  onLanguageChange: (v: LanguageSetting) => void;
  onOpenMenu: () => void;
  state: ServiceState;
  health: HealthStatus | null;
}) {
  const status =
    state === "offline"
      ? { label: t.offline, dot: "bg-error" }
      : health?.llm_configured
        ? { label: t.online, dot: "bg-success" }
        : state === "online"
          ? { label: t.verifiedMode, dot: "bg-warning" }
          : { label: "…", dot: "bg-subtle" };

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-white/80 px-3 backdrop-blur-md sm:px-5">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open navigation"
        className="grid size-9 place-items-center rounded-lg text-ink transition hover:bg-page lg:hidden"
      >
        <Menu className="size-5" />
      </button>

      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
        <span className="hidden text-subtle sm:inline">{t.workspace}</span>
        <ChevronRight className="hidden size-3.5 text-subtle/60 sm:inline" />
        <span className="truncate font-medium text-ink">{t.assistant}</span>
      </nav>

      {health?.demo_mode !== false && (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold/30 bg-gold/[0.08] px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[#8a6a35]">
        <span className="size-1.5 rounded-full bg-gold" />
        <span className="hidden min-[400px]:inline">{t.demoEnv}</span>
        <span className="min-[400px]:hidden">{t.demoShort}</span>
      </span>
      )}

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <span
          className="hidden items-center gap-1.5 text-[12px] text-subtle md:inline-flex"
          title={health ? `Model: ${health.model}` : undefined}
        >
          <span className={cn("size-1.5 rounded-full", status.dot)} />
          {status.label}
        </span>
        <LanguageSelector value={language} onChange={onLanguageChange} label={t.language} autoLabel={t.autoLanguage} autoHint={t.autoHint} />
      </div>
    </header>
  );
}
