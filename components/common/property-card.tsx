import { Building2 } from "lucide-react";

import { CardShell } from "@/components/common/card-shell";
import type { Dict } from "@/lib/i18n";
import type { CustomerDetails } from "@/types/chat";

export function PropertyCard({ data, t }: { data: CustomerDetails; t: Dict }) {
  const rows: [string, string | null][] = [
    [t.project, data.project_name],
    [t.building, data.building_name],
    [t.unit, data.unit_name],
    [t.bookingDate, data.booking_date],
  ];
  return (
    <CardShell icon={Building2} title={t.property} meta={data.customer_name}>
      <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
        {rows.map(([label, value]) => (
          <div key={label} className="bg-white px-4 py-3">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-subtle">{label}</dt>
            <dd className="mt-1 text-[14px] font-semibold text-ink">{value ?? t.notAvailable}</dd>
          </div>
        ))}
      </dl>
    </CardShell>
  );
}
