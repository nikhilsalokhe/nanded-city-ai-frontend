"use client";

import { Download, ExternalLink, FileText } from "lucide-react";

import { CardShell } from "@/components/common/card-shell";
import type { Dict } from "@/lib/i18n";
import { apiUrl } from "@/services/api";
import type { DownloadItem } from "@/types/chat";

function DownloadRow({ item, t }: { item: DownloadItem; t: Dict }) {
  const title =
    item.kind === "receipt"
      ? `${t.receiptNo} ${item.number ?? "—"}`
      : `${t.demandNote} ${item.number ?? ""}${item.ref_no ? ` · DN/${item.ref_no}` : ""}`;
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-page text-navy">
        <FileText className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="truncate text-[13px] font-semibold text-ink">{title}</span>
          <span className="tabular shrink-0 text-[13px] font-semibold text-ink">{item.amount_display}</span>
        </div>
        <div className="truncate text-[12px] text-subtle">
          {[item.date, item.description].filter(Boolean).join(" · ") || t.notAvailable}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <a
          href={apiUrl(item.url)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-[12.5px] font-medium text-white shadow-xs transition hover:bg-navy/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          <ExternalLink className="size-3.5" />
          {t.viewPdf}
        </a>
        <a
          href={`${apiUrl(item.url)}?download=1`}
          download={item.filename}
          title={t.downloadPdf}
          aria-label={`${t.downloadPdf} – ${title}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-navy shadow-xs transition hover:border-navy/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          <Download className="size-3.5" />
          <span className="hidden sm:inline">{t.download}</span>
        </a>
      </div>
    </div>
  );
}

export function DownloadCard({ items, t }: { items: DownloadItem[]; t: Dict }) {
  return (
    <CardShell icon={FileText} title={t.pdfDocuments} meta={items.length > 1 ? items.length : undefined}>
      <div className="divide-y divide-line">
        {items.map((item) => (
          <DownloadRow key={item.url} item={item} t={t} />
        ))}
      </div>
    </CardShell>
  );
}
