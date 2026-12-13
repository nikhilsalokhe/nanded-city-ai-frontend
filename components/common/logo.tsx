import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative grid size-9 place-items-center rounded-xl bg-gradient-to-br from-navy to-navy-dark text-white shadow-[0_6px_16px_-6px_rgb(20_39_71/0.6)]",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none">
        <path d="M4 20V10.5L12 4l8 6.5V20" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9.5 20v-5.5h5V20" stroke="#D9B77E" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
      <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-gold" />
    </div>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark />
      {!compact && (
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight text-ink">Nanded City AI</div>
          <div className="text-[11px] font-medium text-subtle">Property Customer Assistant</div>
        </div>
      )}
    </div>
  );
}
