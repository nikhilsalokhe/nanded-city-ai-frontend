"use client";

import { ArrowUp, Languages, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import type { Dict } from "@/lib/i18n";
import { LANGUAGE_LABELS } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { LanguageCode, LanguageSetting } from "@/types/chat";

export function Composer({
  t,
  loading,
  onSend,
  maxLength,
  languageSetting,
  conversationLanguage,
}: {
  t: Dict;
  loading: boolean;
  onSend: (text: string) => Promise<boolean>;
  maxLength: number;
  languageSetting: LanguageSetting;
  conversationLanguage: LanguageCode | null;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const canSend = value.trim().length > 0 && !loading;

  const submit = async () => {
    if (!canSend) return;
    const text = value;
    setValue("");
    const ok = await onSend(text);
    if (!ok) setValue(text);
    ref.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  };

  const langLabel =
    languageSetting === "auto"
      ? `${t.autoDetected} ${conversationLanguage ? LANGUAGE_LABELS[conversationLanguage] : "…"}`
      : LANGUAGE_LABELS[languageSetting];
  const remaining = maxLength - value.length;

  return (
    <div className="rounded-2xl border border-line bg-white p-2 shadow-[0_1px_2px_rgb(28_41_64/0.04),0_12px_32px_-16px_rgb(28_41_64/0.2)] transition focus-within:border-navy/30 focus-within:ring-4 focus-within:ring-navy/[0.06]">
      <textarea
        ref={ref}
        rows={1}
        value={value}
        maxLength={maxLength}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={t.placeholder}
        aria-label={t.placeholder}
        className="block max-h-[180px] w-full resize-none bg-transparent px-2.5 py-2 text-[14.5px] leading-relaxed text-ink outline-none placeholder:text-subtle"
      />
      <div className="flex items-center justify-between gap-2 px-1 pt-1">
        <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-subtle">
          <span className="inline-flex items-center gap-1 rounded-md bg-page px-1.5 py-1">
            <Languages className="size-3.5" />
            <span className="truncate">{langLabel}</span>
          </span>
          <span className="hidden truncate sm:inline">{t.hint}</span>
          {remaining < 100 && <span className={cn(remaining < 20 && "text-error")}>{remaining}</span>}
        </div>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={!canSend}
          aria-label={t.send}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl transition",
            canSend
              ? "bg-navy text-white shadow-[0_6px_14px_-6px_rgb(20_39_71/0.7)] hover:bg-navy-dark"
              : "bg-muted text-subtle",
          )}
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
        </button>
      </div>
    </div>
  );
}
