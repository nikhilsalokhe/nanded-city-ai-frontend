"use client";

import { ArrowUp, AudioLines, Check, Languages, Loader2, Mic, Square, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import type { Dict } from "@/lib/i18n";
import { LANGUAGE_LABELS } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { LanguageCode, LanguageSetting } from "@/types/chat";

const VOICE_LANG_KEY = "nc-voice-lang";
const VOICE_LANGS: LanguageCode[] = ["mr", "hi", "en"];
const VOICE_LANG_SHORT: Record<LanguageCode, string> = { mr: "मरा", hi: "हिं", en: "EN" };

function joinText(a: string, b: string): string {
  const x = a.trim();
  const y = b.trim();
  return x && y ? `${x} ${y}` : x || y;
}

function formatElapsed(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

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
  const [voiceLang, setVoiceLang] = useState<LanguageCode | null>(null); // chosen on the voice-language chip
  const [reviewing, setReviewing] = useState(false); // dictated text is in the box, waiting to be checked and sent
  const [elapsed, setElapsed] = useState(0);
  const [baseText, setBaseText] = useState(""); // typed before recording started; dictation is added after it

  useEffect(() => {
    const saved = window.localStorage.getItem(VOICE_LANG_KEY);
    if (saved === "mr" || saved === "hi" || saved === "en") setVoiceLang(saved);
  }, []);

  // Speech language: the chip's choice, else the selected reply language, else (Auto) the conversation's language.
  const speechLang: LanguageCode =
    voiceLang ?? (languageSetting !== "auto" ? languageSetting : (conversationLanguage ?? "en"));
  const shown = speech.listening ? joinText(baseText, speech.transcript) : value;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [shown]);

  useEffect(() => {
    onListeningChange?.(speech.listening);
  }, [speech.listening, onListeningChange]);

  useEffect(() => {
    if (!speech.listening) return;
    const started = Date.now();
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);
    return () => {
      window.clearInterval(id);
      setElapsed(0);
    };
  }, [speech.listening]);

  const canSend = value.trim().length > 0 && !loading && !speech.listening;

  const submit = async (text = value) => {
    if (!text.trim() || loading) return;
    setReviewing(false);
    setValue("");
    const ok = await onSend(text);
    if (!ok) setValue(text);
    ref.current?.focus();
  };

  // Recording never sends anything by itself. Pauses keep it going; when the customer taps Stop (or the check
  // button) the words go into the box, to be checked, edited and sent by hand — also in voice conversation mode.
  const toggleMic = () => {
    if (speech.listening) {
      speech.stop();
      return;
    }
    if (speech.requesting) return;
    setBaseText(value);
    setReviewing(false);
    void speech.start(speechLang, (heard) => {
      if (!heard) return;
      setValue((prev) => joinText(prev, heard).slice(0, maxLength));
      setReviewing(true);
      requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      });
    });
  };

  const cycleVoiceLang = () => {
    const next = VOICE_LANGS[(VOICE_LANGS.indexOf(speechLang) + 1) % VOICE_LANGS.length];
    setVoiceLang(next);
    window.localStorage.setItem(VOICE_LANG_KEY, next);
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
    : speech.error === "network"
      ? t.micNetwork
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
  const statusText = speechMessage ?? (speech.listening ? t.micHint : reviewing ? t.micReview : voiceMode ? t.voiceModeOn : null);

  return (
    <div>
      {statusText && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "mb-2 rounded-xl px-3 py-2 text-[12px] leading-snug",
            speechMessage ? "border border-warning/30 bg-warning/[0.07] text-ink/80" : "border border-brand/10 bg-brand/[0.04] text-brand-ink/80",
          )}
        >
          {statusText}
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
          onChange={(e) => {
            setValue(e.target.value);
            if (!e.target.value.trim()) setReviewing(false);
          }}
          onKeyDown={onKeyDown}
          placeholder={speech.listening ? t.listening : t.placeholder}
          aria-label={t.placeholder}
          className="block max-h-[180px] w-full resize-none bg-transparent px-2.5 py-2 text-[14.5px] leading-relaxed text-ink outline-none placeholder:text-subtle"
        />
        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-subtle">
            {speech.listening ? (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-error/[0.08] px-1.5 py-1 font-medium tabular-nums text-error">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-error/60" />
                  <span className="relative inline-flex size-2 rounded-full bg-error" />
                </span>
                {t.micRecording} {formatElapsed(elapsed)} · {LANGUAGE_LABELS[speechLang]}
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
            {speech.listening ? (
              <button
                type="button"
                onClick={speech.cancel}
                title={t.micCancel}
                aria-label={t.micCancel}
                className="grid size-9 place-items-center rounded-xl text-subtle transition hover:bg-page hover:text-error"
              >
                <X className="size-4" />
              </button>
            ) : (
              speech.supported && (
                <button
                  type="button"
                  onClick={cycleVoiceLang}
                  title={`${t.micLanguage}: ${LANGUAGE_LABELS[speechLang]}`}
                  aria-label={`${t.micLanguage}: ${LANGUAGE_LABELS[speechLang]}`}
                  className="h-9 rounded-xl px-2 text-[11.5px] font-medium text-subtle transition hover:bg-page hover:text-brand-ink"
                >
                  {VOICE_LANG_SHORT[speechLang]}
                </button>
              )
            )}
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
              onClick={() => (speech.listening ? speech.stop() : void submit())}
              disabled={!speech.listening && !canSend}
              aria-label={speech.listening ? t.micStopReview : t.send}
              title={speech.listening ? t.micStopReview : t.send}
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-xl transition",
                canSend || speech.listening
                  ? "bg-brand text-ink shadow-[0_6px_14px_-6px_rgb(194_120_24/0.7)] hover:bg-brand-dark"
                  : "bg-muted text-subtle",
              )}
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : speech.listening ? (
                <Check className="size-4" />
              ) : (
                <ArrowUp className="size-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
