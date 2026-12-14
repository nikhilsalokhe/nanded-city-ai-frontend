import { Info, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils";

export function Notice({ text, tone = "info" }: { text: string; tone?: "info" | "warning" }) {
  const Icon = tone === "warning" ? TriangleAlert : Info;
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed",
        tone === "warning"
          ? "border-warning/25 bg-warning/[0.06] text-[#8a5f1c]"
          : "border-brand/10 bg-brand/[0.035] text-ink/80",
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", tone === "warning" ? "text-warning" : "text-brand-ink/60")} />
      <span>{text}</span>
    </div>
  );
}
