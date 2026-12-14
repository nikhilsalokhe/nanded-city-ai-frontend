import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function CardShell({
  icon: Icon,
  title,
  meta,
  children,
  footer,
  className,
}: {
  icon: LucideIcon;
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(28_41_64/0.04),0_8px_24px_-12px_rgb(28_41_64/0.12)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line bg-gradient-to-b from-white to-page/60 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-lg bg-brand/[0.07] text-brand-ink">
            <Icon className="size-[15px]" />
          </span>
          <span className="text-[13.5px] font-semibold text-ink">{title}</span>
        </div>
        {meta && <div className="text-[12px] text-subtle">{meta}</div>}
      </div>
      <div>{children}</div>
      {footer && <div className="border-t border-line bg-page/60 px-4 py-3">{footer}</div>}
    </div>
  );
}
