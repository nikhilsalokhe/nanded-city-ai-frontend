"use client";

import { Check, ChevronDown, Globe } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LANGUAGE_LABELS } from "@/lib/i18n";
import type { LanguageSetting } from "@/types/chat";

const OPTIONS: LanguageSetting[] = ["auto", "mr", "hi", "en"];

export function LanguageSelector({
  value,
  onChange,
  label,
  autoLabel = LANGUAGE_LABELS.auto,
  autoHint = "detect",
  id = "language-selector",
}: {
  value: LanguageSetting;
  onChange: (v: LanguageSetting) => void;
  label: string;
  /** "Auto" and its hint in the page's language. */
  autoLabel?: string;
  autoHint?: string;
  /** Fixed DOM id for the trigger (one selector per page). Without it Base UI derives the id from React's useId,
   * which encodes the component's position in the whole tree; when Next's dev tree differs between the server
   * render and hydration, that id differs too and React reports a hydration mismatch. */
  id?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        id={id}
        aria-label={label}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-[12.5px] font-medium text-ink shadow-xs outline-none transition hover:border-brand/25 focus-visible:ring-2 focus-visible:ring-brand/20"
      >
        <Globe className="size-3.5 text-brand-ink" />
        {value === "auto" ? autoLabel : LANGUAGE_LABELS[value]}
        <ChevronDown className="size-3.5 text-subtle" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {OPTIONS.map((opt) => (
          <DropdownMenuItem key={opt} onClick={() => onChange(opt)} className="flex items-center justify-between">
            <span>
              {opt === "auto" ? autoLabel : LANGUAGE_LABELS[opt]}
              {opt === "auto" && <span className="ml-1.5 text-[11px] text-subtle">{autoHint}</span>}
            </span>
            {value === opt && <Check className="size-3.5 text-brand-ink" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
