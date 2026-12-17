"use client";

import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Bell,
  CalendarRange,
  FileText,
  Hash,
  Home,
  LifeBuoy,
  ReceiptText,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { LogoMark } from "@/components/common/logo";
import { SUGGESTIONS, greetingFor, type Dict, type Suggestion } from "@/lib/i18n";
import type { LanguageCode } from "@/types/chat";

export const SUGGESTION_ICONS: Record<Suggestion["icon"], LucideIcon> = {
  home: Home,
  wallet: Wallet,
  calendar: CalendarRange,
  receipt: ReceiptText,
  hash: Hash,
  file: FileText,
  bell: Bell,
  wrench: Wrench,
  life: LifeBuoy,
};

export function Welcome({
  t,
  lang,
  customerName,
  onAsk,
  disabled,
}: {
  t: Dict;
  lang: LanguageCode;
  customerName: string;
  onAsk: (q: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-1 pb-6 pt-6 sm:pt-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <LogoMark className="size-12 rounded-2xl" />
      </motion.div>
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.35 }}
        className="mt-5 text-center text-[26px] font-semibold tracking-tight text-ink sm:text-[30px]"
      >
        {greetingFor(t)}, <span className="text-brand-ink">{customerName}</span>
      </motion.h1>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.35 }}
        className="mt-2.5 max-w-xl text-balance text-center text-[14.5px] leading-relaxed text-subtle"
      >
        {t.intro}
      </motion.p>

      <div className="mt-9 w-full">
        <div className="mb-3 px-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-subtle">
          {t.suggestedTitle}
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {SUGGESTIONS.map((s, i) => {
            const Icon = SUGGESTION_ICONS[s.icon];
            return (
              <motion.button
                key={s.key}
                type="button"
                disabled={disabled}
                onClick={() => onAsk(s.label[lang])}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + i * 0.03, duration: 0.3 }}
                className="group flex items-start gap-3 rounded-xl border border-line bg-white p-3.5 text-left shadow-[0_1px_2px_rgb(28_41_64/0.04)] transition hover:-translate-y-0.5 hover:border-brand/20 hover:shadow-[0_10px_24px_-14px_rgb(28_41_64/0.3)] disabled:pointer-events-none disabled:opacity-60"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand/[0.06] text-brand-ink transition group-hover:bg-brand group-hover:text-ink">
                  <Icon className="size-4" />
                </span>
                <span className="flex-1 pt-1 text-[13.5px] font-medium leading-snug text-ink">{s.label[lang]}</span>
                <ArrowUpRight className="mt-1 size-3.5 shrink-0 text-subtle opacity-0 transition group-hover:opacity-100" />
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
