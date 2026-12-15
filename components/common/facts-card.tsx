import { Calculator, Info } from "lucide-react";

import { CardShell } from "@/components/common/card-shell";
import { cn } from "@/lib/utils";
import type { FactsData } from "@/types/chat";

const STATUS_STYLE: Record<NonNullable<FactsData["status"]>, string> = {
  verified: "border-success/25 bg-success/[0.07] text-success",
  partial: "border-line bg-page text-ink/70",
  unavailable: "border-error/25 bg-error/[0.06] text-error",
};

/** Compact card for a focused answer: a few label/value rows, optional calculation operators and a note. */
export function FactsCard({ data }: { data: FactsData }) {
  return (
    <CardShell
      icon={Calculator}
      title={data.title}
      meta={
        data.status && data.status_label ? (
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
              STATUS_STYLE[data.status],
            )}
          >
            {data.status_label}
          </span>
        ) : undefined
      }
      footer={
        data.note ? (
          <p className="flex items-start gap-2 text-[12px] leading-relaxed text-subtle">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            {data.note}
          </p>
        ) : undefined
      }
    >
      <dl className="divide-y divide-line/70">
        {data.rows.map((row, i) => (
          <div
            key={`${row.label}-${i}`}
            className={cn(
              "flex items-baseline justify-between gap-4 px-4 py-2.5",
              row.emphasis && "bg-brand/[0.035]",
              row.op === "=" && "border-t border-line",
            )}
          >
            <dt className={cn("flex min-w-0 items-baseline gap-2 text-[13px] text-ink/75", row.emphasis && "font-semibold text-ink")}>
              {row.op && <span className="w-3 shrink-0 text-center font-semibold text-subtle">{row.op}</span>}
              <span className="min-w-0">{row.label}</span>
            </dt>
            <dd
              className={cn(
                "tabular shrink-0 text-right text-[13.5px] font-medium text-ink",
                row.emphasis && "text-[15px] font-semibold text-brand-ink",
              )}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </CardShell>
  );
}
