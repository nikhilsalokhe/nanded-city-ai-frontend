"use client";

import { FactsCard } from "@/components/common/facts-card";
import { DownloadCard } from "@/components/documents/download-card";
import { PropertyCard } from "@/components/common/property-card";
import { BookingBreakupCard } from "@/components/payments/booking-breakup-card";
import { PaymentScheduleCard } from "@/components/payments/payment-schedule-card";
import { LatestReceiptCard, ReceiptListCard, ReceiptSummaryCard } from "@/components/receipts/receipt-cards";
import { SUGGESTIONS, type Dict } from "@/lib/i18n";
import type { ChatBlock, LanguageCode } from "@/types/chat";

export function RichBlocks({
  blocks,
  t,
  lang,
  onAsk,
}: {
  blocks: ChatBlock[];
  t: Dict;
  lang: LanguageCode;
  onAsk: (q: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "facts":
            return <FactsCard key={i} data={block.data} />;
          case "property":
            return <PropertyCard key={i} data={block.data} t={t} />;
          case "booking_breakup":
            return <BookingBreakupCard key={i} data={block.data} t={t} />;
          case "payment_schedule":
            return <PaymentScheduleCard key={i} data={block.data} t={t} />;
          case "receipts":
            return <ReceiptListCard key={i} receipts={block.data.receipts} summary={block.data.summary} t={t} />;
          case "receipt":
            return <LatestReceiptCard key={i} receipt={block.data} t={t} />;
          case "receipt_summary":
            return <ReceiptSummaryCard key={i} summary={block.data} t={t} />;
          case "documents":
            return <DownloadCard key={i} items={block.data.items} t={t} />;
          case "suggestions":
            return (
              <div key={i} className="flex flex-wrap gap-2">
                {SUGGESTIONS.slice(0, 5).map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => onAsk(s.label[lang])}
                    className="rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] text-ink/80 shadow-xs transition hover:border-brand/25 hover:text-brand-ink"
                  >
                    {s.label[lang]}
                  </button>
                ))}
              </div>
            );
          default:
            return null; // "notice" blocks are rendered by the message bubble itself
        }
      })}
    </div>
  );
}
