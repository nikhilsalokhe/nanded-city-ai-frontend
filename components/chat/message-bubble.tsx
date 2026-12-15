"use client";

import { motion } from "framer-motion";
import {
  Check,
  Copy,
  Info,
  Pencil,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  WifiOff,
} from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { MessageText } from "@/components/chat/message-text";
import { RichBlocks } from "@/components/chat/rich-blocks";
import { LogoMark } from "@/components/common/logo";
import { DICTS, LANGUAGE_LABELS, type Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ChatMessage, LanguageCode } from "@/types/chat";

function time(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function SourceTag({ message, t }: { message: ChatMessage; t: Dict }) {
  if (!message.source) return null;
  const verified = message.source === "verified-demo-data";
  const ai = message.source === "ai-assisted-demo-data";
  const Icon = verified ? ShieldCheck : ai ? Sparkles : Info;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium",
        verified ? "bg-success/[0.08] text-success" : "bg-brand/[0.06] text-brand-ink/80",
      )}
    >
      <Icon className="size-3" />
      {verified ? t.verified : ai ? t.aiAssisted : t.guidance}
    </span>
  );
}

function ActionButton({
  label,
  onClick,
  children,
  active,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "grid size-7 place-items-center rounded-md transition disabled:opacity-40",
        active ? "bg-brand/[0.08] text-brand-ink" : "text-subtle hover:bg-white hover:text-brand-ink",
      )}
    >
      {children}
    </button>
  );
}

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };
  return { copied, copy };
}

export interface SpeechControls {
  supported: boolean;
  speakingId: string | null;
  speak: (id: string, text: string, lang: LanguageCode) => void;
  stop: () => void;
}

function UserMessage({
  message,
  t,
  busy,
  onEdit,
}: {
  message: ChatMessage;
  t: Dict;
  busy: boolean;
  onEdit: (m: ChatMessage, text: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const { copied, copy } = useCopy();
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!editing || !ref.current) return;
    const el = ref.current;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [editing, draft]);

  const save = async () => {
    const text = draft.trim();
    if (!text) return;
    if (text === message.content.trim()) {
      setEditing(false);
      return;
    }
    setEditing(false);
    await onEdit(message, text);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      setDraft(message.content);
      setEditing(false);
    } else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void save();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="group flex flex-col items-end gap-1"
    >
      {editing ? (
        <div className="w-full max-w-[85%] rounded-2xl border border-brand/25 bg-white p-2 shadow-[0_8px_24px_-14px_rgb(194_120_24/0.5)] sm:max-w-[75%]">
          <textarea
            ref={ref}
            value={draft}
            maxLength={1000}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label={t.edit}
            className="block max-h-[200px] w-full resize-none bg-transparent px-2 py-1.5 text-[14px] leading-relaxed text-ink outline-none"
          />
          <div className="flex justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setDraft(message.content);
                setEditing(false);
              }}
              className="rounded-lg border border-line px-2.5 py-1.5 text-[12.5px] font-medium text-ink/80 transition hover:bg-page"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={!draft.trim() || busy}
              className="rounded-lg bg-brand px-2.5 py-1.5 text-[12.5px] font-medium text-ink transition hover:bg-brand-dark disabled:opacity-50"
            >
              {t.save}
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-[14px] leading-relaxed text-ink shadow-[0_6px_18px_-10px_rgb(194_120_24/0.7)] sm:max-w-[75%]">
          {message.content}
        </div>
      )}
      <div className="flex items-center gap-1 pr-1">
        {!editing && (
          <div className="flex items-center opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <ActionButton label={copied ? t.copied : t.copy} onClick={() => void copy(message.content)}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            </ActionButton>
            {message.serverId && (
              <ActionButton
                label={t.edit}
                disabled={busy}
                onClick={() => {
                  setDraft(message.content);
                  setEditing(true);
                }}
              >
                <Pencil className="size-3.5" />
              </ActionButton>
            )}
          </div>
        )}
        {message.editedAt ? <span className="text-[10.5px] italic text-subtle">{t.edited} ·</span> : null}
        <span className="text-[10.5px] text-subtle">{time(message.createdAt)}</span>
      </div>
    </motion.div>
  );
}

export function MessageBubble({
  message,
  uiLanguage,
  onAsk,
  onRetry,
  onEdit,
  busy = false,
  speech,
  onRate,
}: {
  message: ChatMessage;
  uiLanguage: LanguageCode;
  onAsk: (q: string) => void;
  onRetry: (m: ChatMessage) => void;
  onEdit: (m: ChatMessage, text: string) => Promise<boolean>;
  onRate?: (m: ChatMessage, helpful: boolean) => void;
  busy?: boolean;
  speech?: SpeechControls;
}) {
  const isUser = message.role === "user";
  const lang = message.language ?? uiLanguage;
  const t = DICTS[lang];
  const { copied, copy } = useCopy();

  if (isUser) {
    return <UserMessage message={message} t={DICTS[uiLanguage]} busy={busy} onEdit={onEdit} />;
  }
  const speaking = speech?.speakingId === message.id;

  const blocks = message.blocks ?? [];
  const isNotice = blocks.some((b) => b.type === "notice");
  const rich = blocks.filter((b) => b.type !== "notice");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
      className="flex gap-3"
    >
      <LogoMark className="-mt-2 size-9 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="text-[12.5px] font-semibold text-ink">Nanded City AI</span>
          <span className="text-[10.5px] text-subtle">{time(message.createdAt)}</span>
          {message.language && (
            <span className="rounded-full border border-line bg-white px-1.5 py-0.5 text-[10px] font-medium text-subtle">
              {LANGUAGE_LABELS[message.language]}
            </span>
          )}
        </div>

        {message.error ? (
          <div className="flex flex-col items-start gap-2.5 rounded-2xl rounded-tl-md border border-error/20 bg-error/[0.04] px-4 py-3 text-[13.5px] text-ink/85">
            <div className="flex items-start gap-2">
              <WifiOff className="mt-0.5 size-4 shrink-0 text-error" />
              <span>{message.content}</span>
            </div>
            {message.retryOf && (
              <button
                type="button"
                onClick={() => onRetry(message)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-brand-ink shadow-xs transition hover:border-brand/30"
              >
                <RotateCw className="size-3.5" />
                {DICTS[uiLanguage].retry}
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div
              className={cn(
                "rounded-2xl rounded-tl-md px-4 py-3 text-[14px] leading-relaxed text-ink/90",
                isNotice
                  ? "border border-brand/10 bg-brand/[0.035]"
                  : "border border-line bg-white shadow-[0_1px_2px_rgb(28_41_64/0.04)]",
              )}
            >
              {isNotice ? (
                <div className="flex items-start gap-2.5">
                  <Info className="mt-[3px] size-4 shrink-0 text-brand-ink/60" />
                  <MessageText text={message.content} />
                </div>
              ) : (
                <MessageText text={message.content} />
              )}
            </div>
            {rich.length > 0 && <RichBlocks blocks={rich} t={t} lang={lang} onAsk={onAsk} />}
            <div className="flex flex-wrap items-center gap-1">
              <SourceTag message={message} t={t} />
              <div className="ml-1 flex items-center">
                <ActionButton label={copied ? t.copied : t.copy} onClick={() => void copy(message.content)}>
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                </ActionButton>
                {speech?.supported &&
                  (speaking ? (
                    <ActionButton label={t.stopReading} onClick={speech.stop} active>
                      <Square className="size-3 fill-current" />
                    </ActionButton>
                  ) : (
                    <ActionButton label={t.readAloud} onClick={() => speech.speak(message.id, message.content, lang)}>
                      <Volume2 className="size-3.5" />
                    </ActionButton>
                  ))}
                {onRate && message.serverId && (
                  <>
                    <ActionButton
                      label={t.helpful}
                      onClick={() => onRate(message, true)}
                      active={message.feedback === "helpful"}
                    >
                      <ThumbsUp className={cn("size-3.5", message.feedback === "helpful" && "fill-current")} />
                    </ActionButton>
                    <ActionButton
                      label={t.notHelpful}
                      onClick={() => onRate(message, false)}
                      active={message.feedback === "unhelpful"}
                    >
                      <ThumbsDown className={cn("size-3.5", message.feedback === "unhelpful" && "fill-current")} />
                    </ActionButton>
                  </>
                )}
              </div>
              {message.feedback === "unhelpful" && (
                <span className="ml-1 text-[11px] text-subtle">{t.feedbackThanks}</span>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function TypingIndicator({ label }: { label: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex gap-3">
      <LogoMark className="mt-1 size-9 shrink-0" />
      <div className="flex items-center gap-3 rounded-2xl rounded-tl-md border border-line bg-white px-4 py-3 shadow-[0_1px_2px_rgb(28_41_64/0.04)]">
        <span className="flex items-center gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="typing-dot size-1.5 rounded-full bg-brand" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </span>
        <span className="text-[12.5px] text-subtle">{label}</span>
      </div>
    </motion.div>
  );
}
