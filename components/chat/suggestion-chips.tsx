"use client";

import { SUGGESTION_ICONS } from "@/components/chat/welcome";
import { SUGGESTIONS, type Dict } from "@/lib/i18n";
import type { LanguageCode } from "@/types/chat";

/** One row of suggested questions under the chat box; scrolls sideways on narrow screens. */
export function SuggestionChips({
  t,
  lang,
  onAsk,
  disabled,
}: {
  t: Dict;
  lang: LanguageCode;
  onAsk: (q: string) => void;
  disabled: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={t.suggestedTitle}
      className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-1 sm:px-1 [&::-webkit-scrollbar]:hidden"
    >
      {SUGGESTIONS.map((s) => {
        const Icon = SUGGESTION_ICONS[s.icon];
        return (
          <button
            key={s.key}
            type="button"
            disabled={disabled}
            onClick={() => onAsk(s.label[lang])}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink shadow-[0_1px_2px_rgb(28_41_64/0.04)] transition hover:border-brand/30 hover:bg-brand/[0.06] disabled:pointer-events-none disabled:opacity-50"
          >
            <Icon className="size-3.5 text-brand-ink" />
            {s.label[lang]}
          </button>
        );
      })}
    </div>
  );
}
