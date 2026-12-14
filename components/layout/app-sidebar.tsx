"use client";

import {
  Building2,
  CalendarRange,
  FileText,
  LogOut,
  MessageSquare,
  Plus,
  ReceiptText,
  ShieldCheck,
  Trash2,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { Logo } from "@/components/common/logo";
import type { ServiceState } from "@/hooks/use-session";
import { suggestion, type Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { AuthMe, ConversationSummary, CustomerProfile, LanguageCode } from "@/types/chat";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-2 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-subtle">{children}</div>;
}

function initials(name: string | undefined): string {
  if (!name) return "··";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "··";
}

export function AppSidebar({
  t,
  lang,
  profile,
  me,
  state,
  conversations,
  activeConversation,
  onNewConversation,
  onOpenConversation,
  onDeleteConversation,
  onAsk,
  onLogout,
  busy,
  className,
}: {
  t: Dict;
  lang: LanguageCode;
  profile: CustomerProfile | null;
  me: AuthMe | null;
  state: ServiceState;
  conversations: ConversationSummary[];
  activeConversation: string | null;
  onNewConversation: () => void;
  onOpenConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onAsk: (q: string) => void;
  onLogout: () => void;
  busy: boolean;
  className?: string;
}) {
  const c = me?.customer;
  const quick: { icon: LucideIcon; label: string; key: string; count?: number }[] = [
    { icon: Wallet, label: t.qBreakup, key: "breakup" },
    { icon: CalendarRange, label: t.qSchedule, key: "schedule", count: profile?.payment_schedule_count },
    { icon: ReceiptText, label: t.qReceipts, key: "count", count: profile?.receipt_count },
    { icon: FileText, label: t.qDocuments, key: "documents", count: profile?.document_count },
  ];

  return (
    <aside className={cn("flex h-full w-full flex-col bg-white", className)}>
      <div className="px-4 pb-4 pt-5">
        <Logo />
      </div>

      <div className="px-4">
        <button
          type="button"
          onClick={onNewConversation}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-3 py-2.5 text-[13px] font-medium text-ink shadow-[0_8px_18px_-10px_rgb(194_120_24/0.8)] transition hover:bg-brand-dark disabled:opacity-60"
        >
          <Plus className="size-4" />
          {t.newConversation}
        </button>
      </div>

      <div className="scrollbar-thin mt-5 flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        <div>
          <SectionLabel>{t.demoProperty}</SectionLabel>
          <div className="relative overflow-hidden rounded-xl border border-line bg-gradient-to-br from-brand to-brand-dark p-3.5 text-ink">
            <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-white/40 blur-2xl" />
            <div className="flex items-center gap-2 text-[11px] font-medium text-ink/65">
              <Building2 className="size-3.5" /> {t.project}
            </div>
            {c ? (
              <>
                <div className="mt-1 text-[14px] font-semibold">{c.project_name}</div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[11.5px]">
                  <div>
                    <div className="text-ink/60">{t.building}</div>
                    <div className="font-medium">{c.building_name}</div>
                  </div>
                  <div>
                    <div className="text-ink/60">{t.unit}</div>
                    <div className="font-medium">{c.unit_name}</div>
                  </div>
                  {c.floor_name && (
                    <div>
                      <div className="text-ink/60">{t.selectFloor}</div>
                      <div className="font-medium">{c.floor_name}</div>
                    </div>
                  )}
                  <div className={c.floor_name ? undefined : "col-span-2"}>
                    <div className="text-ink/60">{t.bookingDate}</div>
                    <div className="font-medium">{profile?.customer.booking_date ?? "…"}</div>
                  </div>
                </div>
              </>
            ) : state === "offline" ? (
              <div className="mt-1 text-[12.5px] text-ink/70">{t.offline}</div>
            ) : (
              <div className="mt-2 space-y-2">
                <div className="h-4 w-32 animate-pulse rounded bg-ink/15" />
                <div className="h-3 w-24 animate-pulse rounded bg-ink/10" />
              </div>
            )}
          </div>
        </div>

        <div>
          <SectionLabel>{t.quickAccess}</SectionLabel>
          <nav className="flex flex-col gap-0.5">
            {quick.map((q) => (
              <button
                key={q.key}
                type="button"
                disabled={busy}
                onClick={() => onAsk(suggestion(q.key, lang))}
                className="group flex items-center gap-2.5 rounded-lg px-2 py-2 text-left text-[13px] text-ink/80 transition hover:bg-page hover:text-ink disabled:opacity-60"
              >
                <q.icon className="size-4 text-subtle transition group-hover:text-brand-ink" />
                <span className="flex-1">{q.label}</span>
                {q.count !== undefined && (
                  <span className="tabular rounded-md bg-page px-1.5 py-0.5 text-[10.5px] font-medium text-subtle">
                    {q.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div>
          <SectionLabel>{t.conversations}</SectionLabel>
          {conversations.length === 0 ? (
            <div className="px-2 text-[12px] text-subtle">{t.noConversations}</div>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {conversations.map((conv) => (
                <li key={conv.id} className="group relative">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onOpenConversation(conv.id)}
                    aria-current={conv.id === activeConversation ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg py-2 pl-2 pr-8 text-left text-[12.5px] transition disabled:opacity-60",
                      conv.id === activeConversation ? "bg-brand/[0.06] font-medium text-brand-ink" : "text-ink/80 hover:bg-page",
                    )}
                  >
                    <MessageSquare className="size-3.5 shrink-0 text-subtle" />
                    <span className="truncate">{conv.title || t.untitled}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteConversation(conv.id)}
                    disabled={busy}
                    title={t.deleteConversation}
                    aria-label={`${t.deleteConversation}: ${conv.title || t.untitled}`}
                    className="absolute right-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-subtle opacity-100 transition hover:bg-error/10 hover:text-error sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-3 border-t border-line p-3">
        <div className="flex items-start gap-2.5 rounded-xl bg-success/[0.06] p-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
          <div>
            <div className="text-[12px] font-semibold text-ink">{t.securityTitle}</div>
            <div className="mt-0.5 text-[11px] leading-snug text-subtle">{t.securityText}</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 rounded-xl px-1.5 py-1">
          <div className="grid size-8 place-items-center rounded-full bg-gold/15 text-[12px] font-semibold text-[#8a6a35]">
            {initials(c?.customer_name)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-semibold text-ink">{c?.customer_name ?? "…"}</div>
            <div className="truncate text-[11px] text-subtle">
              {t.demoProfile}
              {c?.masked_mobile ? ` · ${c.masked_mobile}` : ""}
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title={t.signOut}
            aria-label={t.signOut}
            className="grid size-8 place-items-center rounded-lg text-subtle transition hover:bg-page hover:text-error"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
