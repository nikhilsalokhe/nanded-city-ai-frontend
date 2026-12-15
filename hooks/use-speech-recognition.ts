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

/** Longest single recording. Long questions fit easily; a forgotten microphone does not stay on for ever. */
const MAX_RECORDING_MS = 5 * 60 * 1000;
/** Browsers end a recognition session after a pause; it is restarted at once while the customer is recording.
 * A session that ends this quickly, many times in a row, means the engine is failing rather than pausing. */
const FAST_END_MS = 1500;
const MAX_FAST_ENDS = 5;

function ctor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type SpeechError = "unsupported" | "insecure" | "denied" | "no-mic" | "no-speech" | "network" | "failed";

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

function join(...parts: string[]): string {
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" ");
}

/**
 * The final text of one recognition session. Some engines (Chrome on Android) repeat the whole phrase in each new
 * final result ("my booking", "my booking amount"); a result that extends the previous one replaces it.
 */
function sessionFinals(results: ArrayLike<SpeechResult>): { final: string; interim: string } {
  const finals: string[] = [];
  let interim = "";
  for (let i = 0; i < results.length; i++) {
    const res = results[i];
    const text = res[0].transcript.trim();
    if (!text) continue;
    if (!res.isFinal) {
      interim = join(interim, text);
      continue;
    }
    const last = finals[finals.length - 1];
    if (last && text.toLowerCase().startsWith(last.toLowerCase())) finals[finals.length - 1] = text;
    else if (!(last && last.toLowerCase().endsWith(text.toLowerCase()))) finals.push(text);
  }
  return { final: join(...finals), interim };
}

type Session = {
  lang: LanguageCode;
  committed: string; // text from earlier sessions of this recording (before a pause restarted the engine)
  current: string; // final text of the running session
  stopRequested: boolean;
  discard: boolean;
  startedAt: number;
  sessionStartedAt: number;
  fastEnds: number;
  onDone: (text: string) => void;
};

/**
 * Speech-to-text with the browser's Web Speech API.
 *
 * Recording runs from start() until the customer taps stop() (or cancel()). Pausing to think does not end it: the
 * browser closes a recognition session after a few seconds of silence, and the hook immediately opens the next one,
 * keeping what was already recognised. Nothing is ever sent automatically: onDone receives the full transcript once
 * the customer stops, so it can be reviewed and edited before sending.
 */
export function useSpeechRecognition() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<SpeechError | null>(null);
  const [requesting, setRequesting] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const session = useRef<Session | null>(null);
  const micGranted = useRef(false); // asked once and allowed: later taps start straight away
  const limitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setSupported(ctor() !== null), []);

  const finish = useCallback(() => {
    const s = session.current;
    session.current = null;
    rec.current = null;
    if (limitTimer.current) clearTimeout(limitTimer.current);
    limitTimer.current = null;
    setListening(false);
    setTranscript("");
    if (s && !s.discard) s.onDone(join(s.committed, s.current));
  }, []);

  const open = useCallback(
    (s: Session) => {
      const Ctor = ctor();
      if (!Ctor) {
        finish();
        return;
      }
      const r = new Ctor();
      r.lang = SPEECH_LOCALES[s.lang];
      r.continuous = true; // keep listening through pauses
      r.interimResults = true; // show words as they are spoken
      r.maxAlternatives = 1;
      s.current = "";
      s.sessionStartedAt = Date.now();
      r.onresult = (e) => {
        if (session.current !== s) return;
        const { final, interim } = sessionFinals(e.results);
        s.current = final;
        s.fastEnds = 0;
        setTranscript(join(s.committed, final, interim));
      };
      r.onerror = (e) => {
        if (session.current !== s) return;
        if (e.error === "no-speech" || e.error === "aborted") return; // silence: the session restarts in onend
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          micGranted.current = false;
          setError("denied");
        } else if (e.error === "audio-capture") {
          setError("no-mic");
        } else if (e.error === "network") {
          setError("network");
        } else {
          setError("failed");
        }
        s.stopRequested = true; // a real failure ends the recording; what was heard is kept for review
      };
      r.onend = () => {
        if (session.current !== s) return;
        s.committed = join(s.committed, s.current);
        s.current = "";
        const expired = Date.now() - s.startedAt >= MAX_RECORDING_MS;
        s.fastEnds = Date.now() - s.sessionStartedAt < FAST_END_MS ? s.fastEnds + 1 : 0;
        if (s.stopRequested || expired || s.fastEnds >= MAX_FAST_ENDS) {
          finish();
          return;
        }
        // The browser ended the session on a pause: keep recording.
        try {
          open(s);
        } catch {
          finish();
        }
      };
      rec.current = r;
      r.start();
    },
    [finish],
  );

  useEffect(
    () => () => {
      if (session.current) session.current.discard = true;
      rec.current?.abort();
      if (limitTimer.current) clearTimeout(limitTimer.current);
    },
    [],
  );

  /** Stop recording; onDone then receives everything that was said. */
  const stop = useCallback(() => {
    const s = session.current;
    if (!s) return;
    s.stopRequested = true;
    try {
      rec.current?.stop(); // delivers the last words, then onend finishes
    } catch {
      finish();
    }
  }, [finish]);

  /** Stop recording and throw the words away. */
  const cancel = useCallback(() => {
    const s = session.current;
    if (!s) return;
    s.stopRequested = true;
    s.discard = true;
    rec.current?.abort();
    finish();
  }, [finish]);

  /** Start recording in `lang`. onDone receives the transcript (possibly empty) when recording stops. */
  const start = useCallback(
    async (lang: LanguageCode, onDone: (text: string) => void) => {
      if (session.current) return;
      if (!ctor()) {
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
      const now = Date.now();
      const s: Session = {
        lang, committed: "", current: "", stopRequested: false, discard: false,
        startedAt: now, sessionStartedAt: now, fastEnds: 0, onDone,
      };
      session.current = s;
      setError(null);
      setTranscript("");
      try {
        open(s);
        setListening(true);
        limitTimer.current = setTimeout(() => {
          if (session.current === s) {
            s.stopRequested = true;
            rec.current?.stop();
          }
        }, MAX_RECORDING_MS);
      } catch {
        session.current = null;
        setError("failed");
        setListening(false);
      }
    },
    [open],
  );

  return {
    supported,
    listening,
    requesting,
    transcript,
    error,
    start,
    stop,
    cancel,
    clearError: useCallback(() => setError(null), []),
  };
}
