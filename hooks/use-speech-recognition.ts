"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { LanguageCode } from "@/types/chat";

/* Minimal typings for the Web Speech API (not in TypeScript's DOM lib). */
interface SpeechAlternative {
  transcript: string;
}
interface SpeechResult {
  isFinal: boolean;
  0: SpeechAlternative;
}
interface SpeechResultEvent {
  resultIndex: number;
  results: ArrayLike<SpeechResult>;
}
interface SpeechErrorEvent {
  error: string;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

export const SPEECH_LOCALES: Record<LanguageCode, string> = { mr: "mr-IN", hi: "hi-IN", en: "en-IN" };

function ctor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type SpeechError = "unsupported" | "insecure" | "denied" | "no-mic" | "no-speech" | "failed";

/**
 * Ask the browser for the microphone so it shows its permission prompt (on phones the Web Speech API
 * alone often fails without asking). The stream is released at once: recognition opens its own.
 * Returns null when access is granted, otherwise the error to show.
 */
async function requestMicrophone(): Promise<SpeechError | null> {
  if (!window.isSecureContext) return "insecure"; // browsers only allow the mic on https:// or localhost
  const media = navigator.mediaDevices;
  if (!media?.getUserMedia) return null; // no way to ask up front: let recognition ask
  try {
    const stream = await media.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return null;
  } catch (e) {
    const name = e instanceof DOMException ? e.name : "";
    if (name === "NotAllowedError" || name === "SecurityError") return "denied";
    if (name === "NotFoundError" || name === "OverconstrainedError") return "no-mic";
    if (name === "NotReadableError") return "failed"; // mic busy in another app
    return null;
  }
}

/**
 * Speech-to-text with the browser's Web Speech API. The microphone is used only between start() and
 * stop()/the end of one utterance; it is never left listening.
 */
export function useSpeechRecognition() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<SpeechError | null>(null);
  const rec = useRef<Recognition | null>(null);
  const micGranted = useRef(false); // asked once and allowed: later taps start straight away
  const [requesting, setRequesting] = useState(false);

  useEffect(() => setSupported(ctor() !== null), []);

  useEffect(() => () => rec.current?.abort(), []);

  const stop = useCallback(() => {
    rec.current?.stop();
  }, []);

  /** Listen for one utterance. onFinal receives the recognised text (possibly empty). */
  const start = useCallback(async (lang: LanguageCode, onFinal: (text: string) => void) => {
    const Ctor = ctor();
    if (!Ctor) {
      setError(typeof window !== "undefined" && !window.isSecureContext ? "insecure" : "unsupported");
      return;
    }
    if (!micGranted.current) {
      setError(null);
      setRequesting(true);
      const problem = await requestMicrophone();
      setRequesting(false);
      if (problem) {
        setError(problem);
        return;
      }
      micGranted.current = true;
    }
    rec.current?.abort();
    const r = new Ctor();
    r.lang = SPEECH_LOCALES[lang];
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 1;
    let finalText = "";
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else live += res[0].transcript;
      }
      setInterim((finalText + live).trim());
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") micGranted.current = false;
      setError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied" : e.error === "no-speech" ? "no-speech" : e.error === "aborted" ? null : "failed");
    };
    r.onend = () => {
      setListening(false);
      setInterim("");
      rec.current = null;
      onFinal(finalText.trim());
    };
    rec.current = r;
    setError(null);
    setInterim("");
    try {
      r.start();
      setListening(true);
    } catch {
      setError("failed");
      setListening(false);
    }
  }, []);

  return { supported, listening, requesting, interim, error, start, stop, clearError: () => setError(null) };
}
