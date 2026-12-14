import Image from "next/image";

import { cn } from "@/lib/utils";

/** Assistant avatar in the conversation: the Nanded City bird, background removed (public/nanded-city-bird.png). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative size-9",
        className,
      )}
      aria-hidden
    >
      <Image src="/nanded-city-bird.png" alt="" fill sizes="64px" className="object-contain drop-shadow-[0_3px_6px_rgb(28_41_64/0.18)]" />
    </div>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      {/* Company logo (public/nanded-city-logo.svg), shown before the product name */}
      <Image
        src="/nanded-city-logo.svg"
        alt="Nanded City"
        width={226}
        height={102}
        priority
        unoptimized
        className="h-9 w-auto shrink-0"
      />
      {!compact && (
        <div className="min-w-0 border-l border-line pl-2.5 leading-tight">
          <div className="text-[15px] font-semibold tracking-tight text-ink">Nanded City AI</div>
          <div className="whitespace-nowrap text-[10.5px] font-medium text-subtle">Property Customer Assistant</div>
        </div>
      )}
    </div>
  );
}
