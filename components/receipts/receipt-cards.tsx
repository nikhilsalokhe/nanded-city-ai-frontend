"use client";

import { ChevronDown, ReceiptText } from "lucide-react";
import { useState } from "react";

import { CardShell } from "@/components/common/card-shell";
import type { Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Receipt, ReceiptSummary } from "@/types/chat";

function ReceiptRow({ r, t, highlight = false }: { r: Receipt; t: Dict; highlight?: boolean }) {
  const meta = [r.payment_mode, r.bank_name].filter(Boolean).join(" · ");
  return (
    <div className={cn("flex items-start gap-3 px-4 py-3", highlight && "bg-gold/[0.04]")}>
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-page text-brand-ink">
        <ReceiptText className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-ink">
              {r.receipt_number ? `${t.receiptNo} ${r.receipt_number}` : t.receiptNo + " —"}
            </div>
            <div className="text-[12px] text-subtle">{r.receipt_date ?? t.notAvailable}</div>
          </div>
          <div className="tabular shrink-0 text-[14px] font-semibold text-ink">{r.amount_display}</div>
        </div>
        {meta && <div className="mt-1 text-[12px] text-ink/70">{meta}</div>}
        {r.narration && <div className="mt-1 line-clamp-2 text-[12px] text-subtle">{r.narration}</div>}
      </div>
    </div>
  );
}

function SummaryStrip({ summary, t }: { summary: ReceiptSummary; t: Dict }) {
  return (
    <div className="grid grid-cols-2 gap-px bg-line">
      <div className="bg-white px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wide text-subtle">{t.receiptCount}</div>
        <div className="tabular mt-1 text-[18px] font-semibold text-ink">{summary.count}</div>
      </div>
      <div className="bg-white px-4 py-3">
        <div className="text-[11px] font-medium uppercase tracking-wide text-subtle">{t.receiptTotal}</div>
        <div className="tabular mt-1 text-[18px] font-semibold text-brand-ink">{summary.total_display}</div>
      </div>
    </div>
  );
}

export function ReceiptListCard({
  receipts,
  summary,
  t,
}: {
  receipts: Receipt[];
  summary: ReceiptSummary;
  t: Dict;
}) {
  const [expanded, setExpanded] = useState(false);
  const rows = expanded ? receipts : receipts.slice(0, 4);
  return (
    <CardShell
      icon={ReceiptText}
      title={t.receiptsTitle}
      meta={`${summary.count} ${t.receiptCount.toLowerCase()}`}
      footer={<p className="text-[12px] text-subtle">{t.receiptTotalNote}</p>}
    >
      <SummaryStrip summary={summary} t={t} />
      <div className="divide-y divide-line border-t border-line">
        {rows.map((r, i) => (
          <ReceiptRow key={`${r.receipt_number}-${i}`} r={r} t={t} highlight={i === 0} />
        ))}
      </div>
      {receipts.length > 4 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-center gap-1.5 border-t border-line py-2.5 text-[12.5px] font-medium text-brand-ink hover:bg-page"
        >
          {expanded ? t.showLess : `${t.showAll} (${receipts.length})`}
          <ChevronDown className={cn("size-3.5 transition-transform", expanded && "rotate-180")} />
        </button>
      )}
    </CardShell>
  );
}

export function LatestReceiptCard({ receipt, t }: { receipt: Receipt; t: Dict }) {
  return (
    <CardShell icon={ReceiptText} title={receipt.is_latest === false ? t.receiptTitle : t.latestReceipt}>
      <ReceiptRow r={receipt} t={t} />
    </CardShell>
  );
}

export function ReceiptSummaryCard({ summary, t }: { summary: ReceiptSummary; t: Dict }) {
  return (
    <CardShell
      icon={ReceiptText}
      title={t.receiptsTitle}
      footer={<p className="text-[12px] text-subtle">{t.receiptTotalNote}</p>}
    >
      <SummaryStrip summary={summary} t={t} />
      {summary.latest && (
        <div className="border-t border-line">
          <div className="px-4 pt-3 text-[11px] font-medium uppercase tracking-wide text-subtle">{t.latestReceipt}</div>
          <ReceiptRow r={summary.latest} t={t} />
        </div>
      )}
    </CardShell>
  );
}
