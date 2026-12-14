"use client";

import { ChevronDown, Wallet } from "lucide-react";
import { useState } from "react";

import { CardShell } from "@/components/common/card-shell";
import type { Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { BookingBreakup } from "@/types/chat";

const COLLAPSED_ROWS = 6;

export function BookingBreakupCard({ data, t }: { data: BookingBreakup; t: Dict }) {
  const [expanded, setExpanded] = useState(false);
  const rows = expanded ? data.items : data.items.slice(0, COLLAPSED_ROWS);
  const hidden = data.items.length - COLLAPSED_ROWS;

  return (
    <CardShell
      icon={Wallet}
      title={t.breakupTitle}
      meta={`${data.count} ${t.entries}`}
      footer={
        <div className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[13px] font-semibold text-ink">{t.componentsTotal}</span>
            <span className="tabular text-[16px] font-semibold text-brand-ink">{data.total_display}</span>
          </div>
          <p className="text-[12px] text-subtle">{t.componentsNote}</p>
        </div>
      }
    >
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-subtle">
            <th className="px-4 py-2 font-medium">{t.particular}</th>
            <th className="px-4 py-2 text-right font-medium">{t.amount}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => {
            const isTax = item.particular.toLowerCase().startsWith("gst");
            return (
              <tr key={item.particular} className="border-t border-line/70 transition-colors hover:bg-page/70">
                <td className={cn("px-4 py-2.5 text-ink", isTax && "pl-7 text-ink/70")}>{item.particular}</td>
                <td className={cn("tabular px-4 py-2.5 text-right font-medium text-ink", isTax && "text-ink/70")}>
                  {item.amount_display}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-center gap-1.5 border-t border-line py-2.5 text-[12.5px] font-medium text-brand-ink transition-colors hover:bg-page"
        >
          {expanded ? t.showLess : `${t.showAll} (${data.items.length})`}
          <ChevronDown className={cn("size-3.5 transition-transform", expanded && "rotate-180")} />
        </button>
      )}
    </CardShell>
  );
}
