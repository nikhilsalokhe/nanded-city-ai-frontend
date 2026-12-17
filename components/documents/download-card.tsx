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
    // Phones: details on top, buttons on their own row below (side by side they squeezed the details to nothing).
    <div className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-page text-brand-ink">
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
          {(item.demonstration_copy || item.sample) && (
            <span
              title={t.demonstrationCopyNote}
              className="mt-1 inline-flex items-center rounded-full border border-warning/30 bg-warning/[0.08] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8a5a12]"
            >
              {item.sample ? t.sampleData : t.demonstrationCopy}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 pl-11 sm:pl-0">
        <a
          href={`${apiUrl(item.url)}?inline=1`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[12.5px] font-medium text-ink shadow-xs transition hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <ExternalLink className="size-3.5" />
          {t.viewPdf}
        </a>
        <a
          href={apiUrl(item.url)}
          download={item.filename}
          title={t.downloadPdf}
          aria-label={`${t.downloadPdf} – ${title}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-brand-ink shadow-xs transition hover:border-brand/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Download className="size-3.5" />
          <span>{t.download}</span>
        </a>
      </div>
    </div>
  );
}

export function DownloadCard({ items, t }: { items: DownloadItem[]; t: Dict }) {
  return (
    <CardShell icon={FileText} title={t.pdfDocuments} meta={items.length > 1 ? items.length : undefined}>
      {items.some((i) => i.demonstration_copy) && (
        <p className="border-b border-line bg-warning/[0.05] px-4 py-2 text-[11.5px] leading-snug text-ink/70">
          {t.demonstrationCopyNote}
        </p>
      )}
      <div className="divide-y divide-line">
        {items.map((item) => (
          <DownloadRow key={item.url} item={item} t={t} />
        ))}
      </div>
    </CardShell>
  );
}
