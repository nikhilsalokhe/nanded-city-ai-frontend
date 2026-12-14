"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { SPEECH_LOCALES } from "@/hooks/use-speech-recognition";
import type { LanguageCode } from "@/types/chat";

/** Plain speakable text: no markdown symbols, ₹ read as rupees. */
function speakable(text: string): string {
  return text
    .replace(/[*_`#>|]/g, " ")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/₹\s?/g, "Rs. ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Split long text: some browsers stop speaking utterances longer than ~200 characters. */
function chunks(text: string): string[] {
  const parts = text.match(/[^.!?।\n]+[.!?।]?/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + p).length > 180 && cur) {
      out.push(cur.trim());
      cur = "";
    }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Text-to-speech; only one message plays at a time. */
export function useSpeechSynthesis() {
  const [supported, setSupported] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const run = useRef(0);

  useEffect(() => {
    const ok = typeof window !== "undefined" && "speechSynthesis" in window;
    setSupported(ok);
    if (ok) window.speechSynthesis.getVoices(); // warm up the voice list
    return () => {
      if (ok) window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    run.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (id: string, text: string, lang: LanguageCode, onDone?: () => void) => {
      if (!("speechSynthesis" in window)) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const token = ++run.current;
      const locale = SPEECH_LOCALES[lang];
      const voices = synth.getVoices();
      const voice =
        voices.find((v) => v.lang === locale) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(lang)) ??
        // Marathi voices are rare; a Hindi voice reads Devanagari far better than an English one.
        (lang === "mr" ? voices.find((v) => v.lang.toLowerCase().startsWith("hi")) : undefined);
      const parts = chunks(speakable(text));
      setSpeakingId(id);
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part);
        u.lang = voice?.lang ?? locale;
        if (voice) u.voice = voice;
        u.rate = 1;
        if (i === parts.length - 1) {
          u.onend = () => {
            if (run.current !== token) return;
            setSpeakingId(null);
            onDone?.();
          };
        }
        u.onerror = () => {
          if (run.current === token) setSpeakingId(null);
        };
        synth.speak(u);
      });
    },
    [],
  );

  return { supported, speakingId, speak, stop };
}
