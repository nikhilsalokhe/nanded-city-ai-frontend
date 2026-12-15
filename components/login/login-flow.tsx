"use client";

import { ArrowLeft, Building2, KeyRound, Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";

import { Logo } from "@/components/common/logo";
import { LanguageSelector } from "@/components/layout/language-selector";
import { SearchableSelect } from "@/components/login/searchable-select";
import { DICTS } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  ApiError,
  getBuildings,
  getFloors,
  getProjects,
  getUnits,
  resendOtp,
  verifyOtp,
  verifyProperty,
} from "@/services/api";
import type { LanguageSetting, OtpSent } from "@/types/chat";

type Step = "property" | "otp";

/** Placeholder in the floor list for units with no floor recorded (sent to the API as ""). */
const NO_FLOOR_OPTION = "\u0000no-floor";

function useOptions(load: (() => Promise<string[]>) | null, deps: unknown[]) {
  const [options, setOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setOptions([]);
    if (!load) return;
    setLoading(true);
    load()
      .then((o) => !cancelled && setOptions(o))
      .catch(() => !cancelled && setOptions([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { options, loading };
}

function Stepper({ step, labels }: { step: Step; labels: [string, string] }) {
  const idx = step === "property" ? 0 : 1;
  return (
    <ol className="mb-6 flex items-center justify-center gap-2 text-[12px] font-medium">
      {labels.map((l, i) => (
        <li key={l} className="flex items-center gap-2">
          <span
            className={cn(
              "grid size-6 place-items-center rounded-full text-[11px]",
              i <= idx ? "bg-brand text-ink" : "bg-page text-subtle",
            )}
            aria-current={i === idx ? "step" : undefined}
          >
            {i + 1}
          </span>
          <span className={i <= idx ? "text-ink" : "text-subtle"}>{l}</span>
          {i === 0 && <span className="mx-1 h-px w-8 bg-line" />}
        </li>
      ))}
    </ol>
  );
}

function OtpInput({ length, value, onChange, disabled }: { length: number; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  // Latest digits, updated synchronously so fast typing never works from a stale value.
  const digits = useRef<string[]>([]);
  digits.current = Array.from({ length }, (_, i) => value[i] ?? "");
  useEffect(() => refs.current[0]?.focus(), []);
  useEffect(() => {
    if (value === "") refs.current[0]?.focus();
  }, [value]);
  const setAt = (i: number, d: string) => {
    digits.current[i] = d;
    onChange(digits.current.join(""));
  };
  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (digits) {
      e.preventDefault();
      onChange(digits);
      refs.current[Math.min(digits.length, length - 1)]?.focus();
    }
  };
  return (
    <div className="flex justify-center gap-2.5" role="group">
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={value[i] ?? ""}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, "");
            if (typed.length > 1) {
              // autofill or several characters at once: spread them over the boxes
              const next = (digits.current.slice(0, i).join("") + typed).slice(0, length);
              onChange(next);
              refs.current[Math.min(next.length, length - 1)]?.focus();
              return;
            }
            setAt(i, typed);
            if (typed && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => onKey(i, e)}
          onPaste={onPaste}
          className="size-12 rounded-xl border border-line bg-white text-center text-[20px] font-semibold text-ink shadow-xs outline-none transition focus:border-brand/40 focus:ring-4 focus:ring-brand/[0.07] disabled:opacity-60"
        />
      ))}
    </div>
  );
}

export function LoginFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const [language, setLanguage] = useState<LanguageSetting>("auto");
  const t = DICTS[language === "auto" ? "en" : language];

  const [step, setStep] = useState<Step>("property");
  const [project, setProject] = useState<string | null>(null);
  const [building, setBuilding] = useState<string | null>(null);
  const [floor, setFloor] = useState<string | null>(null);
  const [unit, setUnit] = useState<string | null>(null);
  const [needsLast4, setNeedsLast4] = useState<string | null>(null);
  const [last4, setLast4] = useState("");
  const [otpInfo, setOtpInfo] = useState<OtpSent | null>(null);
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(params.get("expired") ? t.sessionExpired : null);

  const projects = useOptions(() => getProjects().then((r) => r.projects), []);
  const buildings = useOptions(project ? () => getBuildings(project).then((r) => r.buildings) : null, [project]);
  // Floors: some projects (e.g. RHYTHM row houses) record no floor at all — then the step is skipped and
  // the units are listed with floor "". When a building has both, a "No floor" choice is offered.
  const [noFloors, setNoFloors] = useState(false);
  const floors = useOptions(
    project && building
      ? () =>
          getFloors(project, building).then((r) => {
            const none = r.floors.length === 0 && r.has_units_without_floor;
            setNoFloors(none);
            if (none) setFloor("");
            return r.has_units_without_floor && r.floors.length ? [...r.floors, NO_FLOOR_OPTION] : r.floors;
          })
      : null,
    [project, building],
  );
  const units = useOptions(
    project && building && floor !== null ? () => getUnits(project, building, floor).then((r) => r.units) : null,
    [project, building, floor],
  );

  // A single choice is selected automatically (e.g. one project).
  useEffect(() => {
    if (!project && projects.options.length === 1) setProject(projects.options[0]);
  }, [projects.options, project]);
  useEffect(() => {
    if (!building && buildings.options.length === 1) setBuilding(buildings.options[0]);
  }, [buildings.options, building]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const message = useCallback(
    (err: unknown) => (err instanceof ApiError && err.message ? err.message : t.loginError),
    [t],
  );

  const submitProperty = async (e: FormEvent) => {
    e.preventDefault();
    if (!project || !building || floor === null || !unit || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await verifyProperty({ project, building, floor, unit, ...(needsLast4 ? { mobile_last4: last4 } : {}) });
      if (res.status === "needs_verification") {
        setNeedsLast4(res.message);
      } else {
        setOtpInfo(res);
        setOtp("");
        setCooldown(res.resend_in);
        setStep("otp");
      }
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  const submitOtp = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!otpInfo || otp.length !== otpInfo.otp_length || busy) return;
    setBusy(true);
    setError(null);
    try {
      await verifyOtp(otp);
      router.replace("/chat");
    } catch (err) {
      setOtp("");
      setError(message(err));
      if (err instanceof ApiError && (err.kind === "rate_limit" || err.kind === "unauthorized") && /start again|expired/i.test(err.message)) {
        setStep("property");
      }
      setBusy(false);
    }
  };

  // Submit automatically once all digits are entered.
  useEffect(() => {
    if (otpInfo && otp.length === otpInfo.otp_length) void submitOtp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp]);

  const resend = async () => {
    if (cooldown > 0 || busy) return;
    setError(null);
    try {
      const r = await resendOtp();
      setCooldown(r.resend_in);
    } catch (err) {
      setError(message(err));
    }
  };

  const resetSelection = (level: "project" | "building" | "floor" | "unit") => {
    if (level === "project") setBuilding(null);
    if (level === "project" || level === "building") {
      setFloor(null);
      setNoFloors(false);
    }
    if (level !== "unit") setUnit(null);
    setNeedsLast4(null);
    setLast4("");
    setError(null);
  };

  const selectCommon = {
    placeholder: t.choose,
    searchPlaceholder: t.searchPlaceholder,
    emptyText: t.noMatches,
    loadingText: t.loadingList,
  };

  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <div className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-[420px]" aria-hidden />
      <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8">
        <Logo />
        <LanguageSelector value={language} onChange={setLanguage} label={t.language} autoLabel={t.autoLanguage} autoHint={t.autoHint} />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16 pt-4 sm:pb-10 sm:pt-0">
        <div className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgb(28_41_64/0.04),0_24px_48px_-24px_rgb(28_41_64/0.3)] sm:p-8">
          <Stepper step={step} labels={[t.stepProperty, t.stepOtp]} />

          {step === "property" ? (
            <form onSubmit={submitProperty} className="space-y-4" noValidate>
              <div>
                <h1 className="text-[20px] font-semibold tracking-tight text-ink">{t.signInTitle}</h1>
                <p className="mt-1 text-[13.5px] text-subtle">{t.signInIntro}</p>
              </div>
              <SearchableSelect
                {...selectCommon}
                label={t.selectProject}
                value={project}
                options={projects.options}
                loading={projects.loading}
                onChange={(v) => {
                  setProject(v);
                  resetSelection("project");
                }}
              />
              <SearchableSelect
                {...selectCommon}
                label={t.selectBuilding}
                value={building}
                options={buildings.options}
                loading={buildings.loading}
                disabled={!project}
                onChange={(v) => {
                  setBuilding(v);
                  resetSelection("building");
                }}
              />
              <div className={cn("grid gap-3", noFloors ? "grid-cols-1" : "grid-cols-2")}>
                {!noFloors && (
                  <SearchableSelect
                    {...selectCommon}
                    label={t.selectFloor}
                    value={floor === "" ? t.noFloor : floor}
                    options={floors.options.map((o) => (o === NO_FLOOR_OPTION ? t.noFloor : o))}
                    loading={floors.loading}
                    disabled={!building}
                    onChange={(v) => {
                      setFloor(v === t.noFloor ? "" : v);
                      resetSelection("floor");
                    }}
                  />
                )}
                <SearchableSelect
                  {...selectCommon}
                  label={t.selectUnit}
                  value={unit}
                  options={units.options}
                  loading={units.loading}
                  disabled={floor === null}
                  onChange={(v) => {
                    setUnit(v);
                    resetSelection("unit");
                  }}
                />
              </div>

              {needsLast4 && (
                <div className="rounded-xl border border-brand/10 bg-brand/[0.035] p-3.5">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    <Smartphone className="size-4 text-brand-ink" /> {t.extraVerifyTitle}
                  </div>
                  <p className="mt-1 text-[12.5px] text-subtle">{needsLast4}</p>
                  <label className="mt-2.5 block text-[12px] font-medium text-ink/80" htmlFor="last4">
                    {t.mobileLast4}
                  </label>
                  <input
                    id="last4"
                    value={last4}
                    onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    className="mt-1.5 h-11 w-32 rounded-xl border border-line bg-white px-3.5 text-[16px] tracking-[0.3em] shadow-xs outline-none focus:border-brand/40 focus:ring-4 focus:ring-brand/[0.07]"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="rounded-xl border border-error/20 bg-error/[0.05] px-3 py-2 text-[12.5px] text-error">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!project || !building || floor === null || !unit || busy || (needsLast4 !== null && last4.length !== 4)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[14px] font-medium text-ink shadow-[0_8px_18px_-10px_rgb(194_120_24/0.8)] transition hover:bg-brand-dark disabled:opacity-50"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Building2 className="size-4" />}
                {t.continueBtn}
              </button>
            </form>
          ) : (
            otpInfo && (
              <form onSubmit={submitOtp} className="space-y-5" noValidate>
                <div className="text-center">
                  <h1 className="text-[20px] font-semibold tracking-tight text-ink">{t.otpTitle}</h1>
                  <p className="mt-1 text-[13.5px] text-subtle">
                    {t.otpSentTo} <span className="font-medium text-ink">{otpInfo.masked_mobile}</span>
                    {otpInfo.masked_email && (
                      <>
                        {" · "}
                        {t.otpEmail} <span className="font-medium text-ink">{otpInfo.masked_email}</span>
                      </>
                    )}
                  </p>
                  <p className="mt-1 text-[12px] text-subtle">
                    {[`${t.selectUnit} ${otpInfo.property.unit}`, otpInfo.property.floor, otpInfo.property.project].filter(Boolean).join(" · ")}
                  </p>
                </div>

                {otpInfo.demo_mode && otpInfo.demo_otp && (
                  <div className="rounded-xl border border-gold/40 bg-gold/[0.08] p-3">
                    <div className="text-center text-[12.5px] text-ink/80">
                      <div className="flex items-center justify-center gap-1.5 font-semibold text-[#8a6a35]">
                        <KeyRound className="size-3.5 shrink-0" /> {t.demoOtpTitle}
                      </div>
                      {t.demoOtpText}: <span className="font-mono text-[14px] font-semibold tracking-[0.2em] text-ink">{otpInfo.demo_otp}</span>
                    </div>
                  </div>
                )}

                <OtpInput length={otpInfo.otp_length} value={otp} onChange={setOtp} disabled={busy} />

                {error && (
                  <p role="alert" className="rounded-xl border border-error/20 bg-error/[0.05] px-3 py-2 text-center text-[12.5px] text-error">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={otp.length !== otpInfo.otp_length || busy}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-[14px] font-medium text-ink shadow-[0_8px_18px_-10px_rgb(194_120_24/0.8)] transition hover:bg-brand-dark disabled:opacity-50"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                  {busy ? t.signingIn : t.verifyBtn}
                </button>

                <div className="flex items-center justify-between text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("property");
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 text-subtle transition hover:text-brand-ink"
                  >
                    <ArrowLeft className="size-3.5" /> {t.startOver}
                  </button>
                  <button
                    type="button"
                    onClick={() => void resend()}
                    disabled={cooldown > 0}
                    className="font-medium text-brand-ink transition hover:underline disabled:text-subtle disabled:no-underline"
                  >
                    {cooldown > 0 ? `${t.resendIn} ${cooldown}${t.seconds}` : t.resend}
                  </button>
                </div>
              </form>
            )
          )}
        </div>
      </main>
    </div>
  );
}
