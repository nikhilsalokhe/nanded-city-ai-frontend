"use client";

import { ArrowUp, AudioLines, Languages, Loader2, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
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
  voiceMode,
  onVoiceModeChange,
  onListeningChange,
}: {
  t: Dict;
  loading: boolean;
  onSend: (text: string) => Promise<boolean>;
  maxLength: number;
  languageSetting: LanguageSetting;
  conversationLanguage: LanguageCode | null;
  voiceMode: boolean;
  onVoiceModeChange: (on: boolean) => void;
  onListeningChange?: (listening: boolean) => void;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const speech = useSpeechRecognition();

  // Speech language: the selected language, or in Auto mode the conversation's last language.
  const speechLang: LanguageCode = languageSetting !== "auto" ? languageSetting : (conversationLanguage ?? "en");
  const shown = speech.listening ? speech.interim : value;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [shown]);

  useEffect(() => {
    onListeningChange?.(speech.listening);
  }, [speech.listening, onListeningChange]);

  const canSend = value.trim().length > 0 && !loading && !speech.listening;

  const submit = async (text = value) => {
    if (!text.trim() || loading) return;
    setValue("");
    const ok = await onSend(text);
    if (!ok) setValue(text);
    ref.current?.focus();
  };

  const toggleMic = () => {
    if (speech.listening) {
      speech.stop();
      return;
    }
    if (speech.requesting) return;
    void speech.start(speechLang, (heard) => {
      if (!heard) return;
      if (voiceMode) {
        void submit(heard); // voice conversation: send what was said
      } else {
        // put the words in the box so they can be checked and edited before sending
        setValue((prev) => (prev.trim() ? `${prev.trim()} ${heard}` : heard).slice(0, maxLength));
        requestAnimationFrame(() => ref.current?.focus());
      }
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canSend) void submit();
    }
  };

  const langLabel =
    languageSetting === "auto"
      ? `${t.autoDetected} ${conversationLanguage ? LANGUAGE_LABELS[conversationLanguage] : "…"}`
      : LANGUAGE_LABELS[languageSetting];
  const remaining = maxLength - value.length;
  const speechMessage = speech.requesting
    ? t.micAsking
    : speech.error === "unsupported"
      ? t.micUnsupported
      : speech.error === "insecure"
        ? t.micInsecure
        : speech.error === "denied"
          ? t.micDenied
          : speech.error === "no-mic"
            ? t.micMissing
            : speech.error
              ? t.micError
              : null;

  return (
    <div>
      {(speechMessage || voiceMode) && (
        <div
          role="status"
          className={cn(
            "mb-2 rounded-xl px-3 py-2 text-[12px] leading-snug",
            speechMessage ? "border border-warning/30 bg-warning/[0.07] text-ink/80" : "border border-brand/10 bg-brand/[0.04] text-brand-ink/80",
          )}
        >
          {speechMessage ?? t.voiceModeOn}
        </div>
      )}
      <div
        className={cn(
          "rounded-2xl border border-line bg-white p-2 shadow-[0_1px_2px_rgb(28_41_64/0.04),0_12px_32px_-16px_rgb(28_41_64/0.2)] transition focus-within:border-brand/30 focus-within:ring-4 focus-within:ring-brand/[0.06]",
          speech.listening && "border-error/40 ring-4 ring-error/[0.07]",
        )}
      >
        <textarea
          ref={ref}
          rows={1}
          value={shown}
          readOnly={speech.listening}
          maxLength={maxLength}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={speech.listening ? t.listening : t.placeholder}
          aria-label={t.placeholder}
          className="block max-h-[180px] w-full resize-none bg-transparent px-2.5 py-2 text-[14.5px] leading-relaxed text-ink outline-none placeholder:text-subtle"
        />
        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-subtle">
            {speech.listening ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-1.5 py-1 font-medium text-error">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-error/60" />
                  <span className="relative inline-flex size-2 rounded-full bg-error" />
                </span>
                {t.listening} · {LANGUAGE_LABELS[speechLang]}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-page px-1.5 py-1">
                <Languages className="size-3.5" />
                <span className="truncate">{langLabel}</span>
              </span>
            )}
            <span className="hidden truncate md:inline">{t.hint}</span>
            {remaining < 100 && <span className={cn(remaining < 20 && "text-error")}>{remaining}</span>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onVoiceModeChange(!voiceMode)}
              aria-pressed={voiceMode}
              title={t.voiceMode}
              aria-label={t.voiceMode}
              className={cn(
                "grid size-9 place-items-center rounded-xl border transition",
                voiceMode ? "border-brand/30 bg-brand/[0.08] text-brand-ink" : "border-transparent text-subtle hover:bg-page hover:text-brand-ink",
              )}
            >
              <AudioLines className="size-4" />
            </button>
            <button
              type="button"
              onClick={toggleMic}
              disabled={loading && !speech.listening}
              aria-pressed={speech.listening}
              title={speech.supported ? (speech.listening ? t.micStop : t.micStart) : t.micUnsupported}
              aria-label={speech.listening ? t.micStop : t.micStart}
              className={cn(
                "grid size-9 place-items-center rounded-xl transition disabled:opacity-50",
                speech.listening
                  ? "bg-error text-white shadow-[0_6px_14px_-6px_rgb(180_35_24/0.7)]"
                  : "text-brand-ink hover:bg-page",
                !speech.supported && "text-subtle",
              )}
            >
              {speech.listening ? (
                <Square className="size-3.5 fill-current" />
              ) : speech.requesting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Mic className="size-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={!canSend}
              aria-label={t.send}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-xl transition",
                canSend
                  ? "bg-brand text-ink shadow-[0_6px_14px_-6px_rgb(194_120_24/0.7)] hover:bg-brand-dark"
                  : "bg-muted text-subtle",
              )}
            >
              {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
