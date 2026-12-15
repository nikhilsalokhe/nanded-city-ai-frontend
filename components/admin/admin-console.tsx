"use client";

import { Check, KeyRound, LogOut, Plus, Search, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

import { Logo } from "@/components/common/logo";
import { cn } from "@/lib/utils";
import {
  ApiError,
  adminAddMapping,
  adminApprove,
  adminIntents,
  adminLogin,
  adminLogout,
  adminMappings,
  adminMe,
  adminQuestions,
  adminReject,
  adminStats,
  adminWithdrawMapping,
  type IntentMapping,
  type ReviewQuestion,
  type ReviewStats,
  type ReviewView,
} from "@/services/api";

type Tab = ReviewView | "mappings";

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: "review", label: "Needs review", hint: "Not understood, re-worded by the customer, or marked “Not what I asked”." },
  { id: "frequent", label: "Frequent questions", hint: "Most asked question patterns, with what the assistant understood." },
  { id: "disagreements", label: "Model ≠ rules", hint: "The language model and the rule-based detector read these differently." },
  { id: "mappings", label: "Approved mappings", hint: "Used for every customer. Withdraw one to stop using it." },
  { id: "rejected", label: "Rejected", hint: "Patterns that are not learned from." },
];

const SIGNAL_LABELS: Record<string, string> = {
  not_understood: "not understood",
  unhelpful: "“not what I asked”",
  edited: "re-worded",
  out_of_scope: "off-topic",
  helpful: "helpful",
};

const LANG_LABELS: Record<string, string> = { mr: "मराठी", "mr-rom": "Marathi (Roman)", hi: "हिंदी", "hi-rom": "Hindi (Roman)", en: "English" };

function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.kind === "unauthorized") return err.message || "Please sign in again.";
    if (err.kind === "not_found") return "The admin area is not enabled on this server (set ADMIN_KEY).";
    if (err.kind === "rate_limit") return "Too many attempts. Please wait a minute.";
    if (err.message) return err.message;
  }
  return "Something went wrong. Please try again.";
}

function when(iso: string | null) {
  return iso ? new Date(iso).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
}

function Chip({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "warn" | "good" | "brand" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
        tone === "warn" && "bg-error/[0.08] text-error",
        tone === "good" && "bg-success/[0.08] text-success",
        tone === "brand" && "bg-brand/[0.12] text-brand-ink",
        tone === "plain" && "border border-line bg-white text-subtle",
      )}
    >
      {children}
    </span>
  );
}

function SignIn({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adminLogin(key);
      onDone();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="mx-auto mt-16 w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
      <div className="mb-1 flex items-center gap-2 text-[15px] font-semibold text-ink">
        <KeyRound className="size-4 text-brand-ink" /> Admin sign-in
      </div>
      <p className="mb-4 text-[12.5px] text-subtle">Review customer questions and approve how they are understood.</p>
      <input
        type="password"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="Admin key"
        autoComplete="current-password"
        className="h-10 w-full rounded-lg border border-line px-3 text-[14px] outline-none focus:border-brand/40 focus:ring-2 focus:ring-brand/20"
      />
      {error && <p className="mt-2 text-[12.5px] text-error">{error}</p>}
      <button
        type="submit"
        disabled={!key || busy}
        className="mt-4 h-10 w-full rounded-lg bg-brand text-[14px] font-medium text-ink transition hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

function IntentSelect({
  value,
  onChange,
  intents,
}: {
  value: string;
  onChange: (v: string) => void;
  intents: { name: string; description: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 max-w-[15rem] rounded-lg border border-line bg-white px-2 text-[12.5px] text-ink outline-none focus:border-brand/40"
      title={intents.find((i) => i.name === value)?.description}
    >
      <option value="">Choose intent…</option>
      {intents.map((i) => (
        <option key={i.name} value={i.name} title={i.description}>
          {i.name}
        </option>
      ))}
    </select>
  );
}

function QuestionRow({
  q,
  intents,
  onApprove,
  onReject,
}: {
  q: ReviewQuestion;
  intents: { name: string; description: string }[];
  onApprove: (q: ReviewQuestion, intent: string) => Promise<void>;
  onReject: (q: ReviewQuestion) => Promise<void>;
}) {
  const [intent, setIntent] = useState(q.approved_intent ?? q.suggested_intent ?? "");
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const signals = Object.entries(q.signals).filter(([, n]) => n > 0);
  return (
    <li className="flex flex-col gap-3 border-b border-line px-4 py-3.5 last:border-b-0 lg:flex-row lg:items-center">
      <div className="min-w-0 flex-1">
        <div className="text-[14px] font-medium text-ink">{q.pattern}</div>
        {q.english && q.english !== q.pattern && <div className="mt-0.5 text-[12px] text-subtle">≈ {q.english}</div>}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Chip tone="brand">asked {q.count}×</Chip>
          {Object.keys(q.languages).map((l) => (
            <Chip key={l}>{LANG_LABELS[l] ?? l}</Chip>
          ))}
          {signals.map(([s, n]) => (
            <Chip key={s} tone={s === "helpful" ? "good" : s === "out_of_scope" ? "plain" : "warn"}>
              {SIGNAL_LABELS[s] ?? s} ×{n}
            </Chip>
          ))}
          {q.status === "approved" && <Chip tone="good">approved: {q.approved_intent}</Chip>}
          {q.learned_hits > 0 && <Chip tone="good">used {q.learned_hits}×</Chip>}
        </div>
        <div className="mt-1.5 text-[11.5px] text-subtle">
          Answered as <span className="font-medium text-ink/70">{q.final_intent ?? "—"}</span>
          {q.model_intent && <> · model: {q.model_intent}</>}
          {q.rule_intent && <> · rules: {q.rule_intent}</>} · last asked {when(q.last_seen)}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <IntentSelect value={intent} onChange={setIntent} intents={intents} />
        <button
          type="button"
          disabled={!intent || busy}
          onClick={() => run(() => onApprove(q, intent))}
          className="inline-flex h-8 items-center gap-1 rounded-lg bg-success px-3 text-[12.5px] font-medium text-white transition hover:opacity-90 disabled:opacity-40"
        >
          <Check className="size-3.5" /> Approve
        </button>
        {q.status !== "rejected" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => onReject(q))}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-3 text-[12.5px] font-medium text-ink/80 transition hover:border-error/30 hover:text-error disabled:opacity-40"
          >
            <X className="size-3.5" /> Reject
          </button>
        )}
      </div>
    </li>
  );
}

function Mappings({
  intents,
  onChanged,
}: {
  intents: { name: string; description: string }[];
  onChanged: () => void;
}) {
  const [items, setItems] = useState<IntentMapping[] | null>(null);
  const [text, setText] = useState("");
  const [intent, setIntent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      setItems((await adminMappings()).examples);
    } catch (err) {
      setError(errorText(err));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const add = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminAddMapping(text, intent);
      setText("");
      await load();
      onChanged();
    } catch (err) {
      setError(errorText(err));
    }
  };
  const withdraw = async (id: string) => {
    await adminWithdrawMapping(id);
    await load();
    onChanged();
  };
  return (
    <div>
      <form onSubmit={add} className="flex flex-col gap-2 border-b border-line px-4 py-3.5 sm:flex-row sm:items-center">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a question variation, e.g. “What is my booked amount?” (use {date} for any date)"
          className="h-8 min-w-0 flex-1 rounded-lg border border-line px-3 text-[13px] outline-none focus:border-brand/40"
        />
        <IntentSelect value={intent} onChange={setIntent} intents={intents} />
        <button
          type="submit"
          disabled={text.trim().length < 2 || !intent}
          className="inline-flex h-8 items-center gap-1 rounded-lg bg-brand px-3 text-[12.5px] font-medium text-ink transition hover:bg-brand-dark disabled:opacity-40"
        >
          <Plus className="size-3.5" /> Add
        </button>
      </form>
      {error && <p className="px-4 pt-3 text-[12.5px] text-error">{error}</p>}
      {items === null ? (
        <p className="px-4 py-6 text-[13px] text-subtle">Loading…</p>
      ) : items.length === 0 ? (
        <p className="px-4 py-6 text-[13px] text-subtle">No approved mappings yet.</p>
      ) : (
        <ul>
          {items.map((m) => (
            <li key={m.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] text-ink">{m.pattern}</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Chip tone="good">{m.intent}</Chip>
                  <Chip>{m.source === "manual" ? "added by admin" : "from review"}</Chip>
                  <Chip>{when(m.approved_at)}</Chip>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void withdraw(m.id)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-3 text-[12.5px] font-medium text-ink/80 transition hover:border-error/30 hover:text-error"
              >
                <Undo2 className="size-3.5" /> Withdraw
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AdminConsole() {
  const [state, setState] = useState<"checking" | "signed-out" | "ready">("checking");
  const [tab, setTab] = useState<Tab>("review");
  const [search, setSearch] = useState("");
  const [questions, setQuestions] = useState<ReviewQuestion[] | null>(null);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [intents, setIntents] = useState<{ name: string; description: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [s, i] = await Promise.all([adminStats(), adminIntents()]);
      setStats(s);
      setIntents(i.intents);
      if (tab !== "mappings") setQuestions((await adminQuestions(tab, search)).questions);
      setState("ready");
    } catch (err) {
      if (err instanceof ApiError && err.kind === "unauthorized") setState("signed-out");
      else setError(errorText(err));
    }
  }, [tab, search]);

  useEffect(() => {
    adminMe()
      .then(() => setState("ready"))
      .catch(() => setState("signed-out"));
  }, []);

  useEffect(() => {
    if (state !== "ready") return;
    const timer = setTimeout(() => void refresh(), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [state, refresh, search]);

  const approve = async (q: ReviewQuestion, intent: string) => {
    await adminApprove(q.key, intent);
    await refresh();
  };
  const reject = async (q: ReviewQuestion) => {
    await adminReject(q.key);
    await refresh();
  };
  const signOut = async () => {
    await adminLogout().catch(() => undefined);
    setState("signed-out");
  };

  const hint = useMemo(() => TABS.find((x) => x.id === tab)?.hint, [tab]);

  return (
    <div className="min-h-dvh bg-page">
      <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-6">
        <Logo compact />
        <span className="text-[14px] font-semibold text-ink">Question review</span>
        {state === "ready" && (
          <button
            type="button"
            onClick={() => void signOut()}
            className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-[12.5px] font-medium text-ink/80 hover:border-brand/30"
          >
            <LogOut className="size-3.5" /> Sign out
          </button>
        )}
      </header>

      {state === "checking" && <p className="mt-16 text-center text-[13px] text-subtle">Loading…</p>}
      {state === "signed-out" && <SignIn onDone={() => setState("ready")} />}

      {state === "ready" && (
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          <p className="mb-5 max-w-3xl text-[13px] leading-relaxed text-subtle">
            Customer questions are stored as patterns: dates, amounts and receipt numbers are replaced by placeholders
            and no customer or conversation is recorded. Approving a pattern tells the assistant what such questions
            ask for; the answer is still read from each customer&apos;s own record. Nothing is learned until you approve it.
          </p>

          {stats && (
            <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ["Questions asked", stats.questions],
                ["Distinct patterns", stats.patterns],
                ["Need review", stats.needs_review],
                ["Approved mappings", stats.approved_mappings],
              ].map(([label, n]) => (
                <div key={label as string} className="rounded-xl border border-line bg-white px-4 py-3">
                  <div className="text-[11.5px] text-subtle">{label}</div>
                  <div className="mt-0.5 text-[20px] font-semibold text-ink">{n}</div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(28_41_64/0.04)]">
            <div className="flex flex-col gap-3 border-b border-line px-4 pt-3 sm:flex-row sm:items-end sm:justify-between">
              <nav className="-mb-px flex flex-wrap gap-1">
                {TABS.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => setTab(x.id)}
                    className={cn(
                      "border-b-2 px-3 pb-2.5 text-[13px] font-medium transition",
                      tab === x.id ? "border-brand text-ink" : "border-transparent text-subtle hover:text-ink",
                    )}
                  >
                    {x.label}
                    {x.id === "review" && stats ? ` (${stats.needs_review})` : ""}
                  </button>
                ))}
              </nav>
              {tab !== "mappings" && (
                <label className="relative mb-2.5 block">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-subtle" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search questions"
                    className="h-8 w-56 rounded-lg border border-line pr-3 pl-8 text-[12.5px] outline-none focus:border-brand/40"
                  />
                </label>
              )}
            </div>
            {hint && <p className="px-4 pt-3 text-[12px] text-subtle">{hint}</p>}
            {error && <p className="px-4 pt-3 text-[12.5px] text-error">{error}</p>}

            {tab === "mappings" ? (
              <Mappings intents={intents} onChanged={() => void refresh()} />
            ) : questions === null ? (
              <p className="px-4 py-6 text-[13px] text-subtle">Loading…</p>
            ) : questions.length === 0 ? (
              <p className="px-4 py-6 text-[13px] text-subtle">Nothing here.</p>
            ) : (
              <ul>
                {questions.map((q) => (
                  <QuestionRow key={q.key} q={q} intents={intents} onApprove={approve} onReject={reject} />
                ))}
              </ul>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
