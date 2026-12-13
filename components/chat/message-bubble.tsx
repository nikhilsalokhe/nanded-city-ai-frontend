"use client";

import { motion } from "framer-motion";
import { Info, RotateCw, ShieldCheck, Sparkles, WifiOff } from "lucide-react";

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
        verified ? "bg-success/[0.08] text-success" : "bg-navy/[0.06] text-navy/80",
      )}
    >
      <Icon className="size-3" />
      {verified ? t.verified : ai ? t.aiAssisted : t.guidance}
    </span>
  );
}

export function MessageBubble({
  message,
  uiLanguage,
  onAsk,
  onRetry,
}: {
  message: ChatMessage;
  uiLanguage: LanguageCode;
  onAsk: (q: string) => void;
  onRetry: (m: ChatMessage) => void;
}) {
  const isUser = message.role === "user";
  const lang = message.language ?? uiLanguage;
  const t = DICTS[lang];

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="flex flex-col items-end gap-1"
      >
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-navy px-4 py-2.5 text-[14px] leading-relaxed text-white shadow-[0_6px_18px_-10px_rgb(20_39_71/0.7)] sm:max-w-[75%]">
          {message.content}
        </div>
        <span className="pr-1 text-[10.5px] text-subtle">{time(message.createdAt)}</span>
      </motion.div>
    );
  }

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
      <LogoMark className="mt-0.5 size-8 shrink-0 rounded-lg" />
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-navy shadow-xs transition hover:border-navy/30"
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
                  ? "border border-navy/10 bg-navy/[0.035]"
                  : "border border-line bg-white shadow-[0_1px_2px_rgb(28_41_64/0.04)]",
              )}
            >
              {isNotice ? (
                <div className="flex items-start gap-2.5">
                  <Info className="mt-[3px] size-4 shrink-0 text-navy/60" />
                  <MessageText text={message.content} />
                </div>
              ) : (
                <MessageText text={message.content} />
              )}
            </div>
            {rich.length > 0 && <RichBlocks blocks={rich} t={t} lang={lang} onAsk={onAsk} />}
            <div>
              <SourceTag message={message} t={t} />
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
      <LogoMark className="mt-0.5 size-8 shrink-0 rounded-lg" />
      <div className="flex items-center gap-3 rounded-2xl rounded-tl-md border border-line bg-white px-4 py-3 shadow-[0_1px_2px_rgb(28_41_64/0.04)]">
        <span className="flex items-center gap-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="typing-dot size-1.5 rounded-full bg-navy" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </span>
        <span className="text-[12.5px] text-subtle">{label}</span>
      </div>
    </motion.div>
  );
}
