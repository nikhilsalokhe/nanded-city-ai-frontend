"use client";

import { CalendarRange, ChevronDown } from "lucide-react";
import { useState } from "react";

import { CardShell } from "@/components/common/card-shell";
import { Notice } from "@/components/common/notice";
import type { Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PaymentSchedule, ScheduleEntry } from "@/types/chat";

const COLLAPSED = 5;

function DateValue({ value, t }: { value: string | null; t: Dict }) {
  return value ? (
    <span className="text-ink">{value}</span>
  ) : (
    <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-subtle">
      {t.notAvailable}
    </span>
  );
}

function KindPill({ entry, t }: { entry: ScheduleEntry; t: Dict }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide",
        entry.kind === "installment" ? "bg-brand/[0.07] text-brand-ink" : "bg-gold/10 text-[#8a6a35]",
      )}
    >
      {entry.kind === "installment" ? t.installment : t.charge}
    </span>
  );
}

/** Amount, GST and amount + GST for installments, other charges and the whole schedule (Amount hidden on phones). */
function ScheduleTotals({ data, t }: { data: PaymentSchedule; t: Dict }) {
  const totals = data.totals;
  if (!totals) return null;
  const groups = [
    { key: "installments", label: t.scheduleTotalsInstallments, v: totals.installments },
    { key: "charges", label: t.scheduleTotalsCharges, v: totals.charges },
    { key: "all", label: t.scheduleTotalsAll, v: totals.all },
  ] as const;
  return (
    <table className="w-full border-b border-line text-[12px]">
      <thead>
        <tr className="text-left text-[10.5px] uppercase tracking-wide text-subtle">
          <th className="px-4 py-2 font-medium" />
          <th className="hidden px-2 py-2 text-right font-medium md:table-cell">{t.amount}</th>
          <th className="px-2 py-2 text-right font-medium">{t.gst}</th>
          <th className="px-4 py-2 text-right font-medium">{t.scheduleTotalsWithGst}</th>
        </tr>
      </thead>
      <tbody>
        {groups.map(({ key, label, v }) => (
          <tr key={key} className={cn("border-t border-line/70", key === "all" && "bg-page/70 font-semibold")}>
            <td className="px-4 py-2 text-ink">{label}</td>
            <td className="tabular hidden px-2 py-2 text-right text-ink md:table-cell">{v.amount_display}</td>
            <td className="tabular px-2 py-2 text-right text-ink">{v.gst_display}</td>
            <td className="tabular px-4 py-2 text-right text-ink">{v.total_display}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PaymentScheduleCard({ data, t }: { data: PaymentSchedule; t: Dict }) {
  const [expanded, setExpanded] = useState(false);
  const rows = expanded ? data.entries : data.entries.slice(0, COLLAPSED);
  const hidden = data.entries.length - COLLAPSED;

  return (
    <CardShell
      icon={CalendarRange}
      title={t.scheduleTitle}
      meta={`${data.count} ${t.entries} · ${data.installment_count} ${t.installments} · ${data.charge_count} ${t.otherCharges}`}
      footer={!data.has_confirmed_due_dates ? <Notice text={t.dueNote} /> : undefined}
    >
      <ScheduleTotals data={data} t={t} />

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[10.5px] uppercase tracking-wide text-subtle">
              <th className="px-4 py-2 font-medium">#</th>
              <th className="px-2 py-2 font-medium">{t.milestone}</th>
              <th className="px-2 py-2 text-right font-medium">{t.percentage}</th>
              <th className="px-2 py-2 text-right font-medium">{t.amount}</th>
              <th className="px-2 py-2 text-right font-medium">{t.gst}</th>
              <th className="px-2 py-2 font-medium">{t.scheduleDate}</th>
              <th className="px-4 py-2 font-medium">{t.dueDate}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.index} className="border-t border-line/70 align-top hover:bg-page/70">
                <td className="tabular px-4 py-2.5 text-subtle">{e.index}</td>
                <td className="max-w-[240px] px-2 py-2.5">
                  <div className="font-medium text-ink">{e.title ?? "—"}</div>
                  <div className="mt-1">
                    <KindPill entry={e} t={t} />
                  </div>
                </td>
                <td className="tabular px-2 py-2.5 text-right text-ink">{e.percentage ?? "—"}</td>
                <td className="tabular px-2 py-2.5 text-right font-medium text-ink">{e.amount_display ?? "—"}</td>
                <td className="tabular px-2 py-2.5 text-right text-ink/75">{e.gst_display ?? "—"}</td>
                <td className="px-2 py-2.5">
                  <DateValue value={e.schedule_date} t={t} />
                </td>
                <td className="px-4 py-2.5">
                  <DateValue value={e.due_date} t={t} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="divide-y divide-line md:hidden">
        {rows.map((e) => (
          <div key={e.index} className="px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[13px] font-medium text-ink">
                  <span className="mr-1.5 text-subtle">{e.index}.</span>
                  {e.title ?? "—"}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <KindPill entry={e} t={t} />
                  {e.percentage && <span className="text-[11.5px] text-subtle">{e.percentage}</span>}
                </div>
              </div>
              <div className="text-right">
                <div className="tabular text-[13.5px] font-semibold text-ink">{e.amount_display ?? "—"}</div>
                {e.gst_display && (
                  <div className="tabular text-[11.5px] text-subtle">
                    {t.gst} {e.gst_display}
                  </div>
                )}
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11.5px]">
              <div>
                <div className="text-subtle">{t.scheduleDate}</div>
                <DateValue value={e.schedule_date} t={t} />
              </div>
              <div>
                <div className="text-subtle">{t.dueDate}</div>
                <DateValue value={e.due_date} t={t} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-center gap-1.5 border-t border-line py-2.5 text-[12.5px] font-medium text-brand-ink hover:bg-page"
        >
          {expanded ? t.showLess : `${t.showAll} (${data.entries.length})`}
          <ChevronDown className={cn("size-3.5 transition-transform", expanded && "rotate-180")} />
        </button>
      )}
    </CardShell>
  );
}
