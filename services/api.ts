import type {
  AuthMe,
  ChatApiResponse,
  ConversationDetail,
  ConversationSummary,
  CustomerProfile,
  HealthStatus,
  LanguageCode,
  LanguageSetting,
  OtpSent,
  PropertySelection,
  StoredMessage,
  VerifyPropertyResult,
} from "@/types/chat";

/** Same-origin: Next.js proxies /api/* to the backend, so cookies are first-party. */
const CHAT_TIMEOUT_MS = 35_000;

export type ApiErrorKind = "network" | "timeout" | "rate_limit" | "validation" | "unauthorized" | "not_found" | "unavailable" | "server";

export class ApiError extends Error {
  constructor(
    public kind: ApiErrorKind,
    message: string,
    public status = 0,
  ) {
    super(message);
  }
}

/** Called when any request finds the session gone (401), so the app can return to the login page. */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function request<T>(path: string, init: RequestInit = {}, timeoutMs = 12_000, authRedirect = true): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(path, { ...init, credentials: "same-origin", signal: controller.signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw new ApiError("timeout", "timeout");
    throw new ApiError("network", "network");
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = typeof body?.detail === "string" ? body.detail : "";
    } catch {
      /* ignore */
    }
    const s = response.status;
    if (s === 401) {
      if (authRedirect) onUnauthorized?.();
      throw new ApiError("unauthorized", detail, s);
    }
    if (s === 429) throw new ApiError("rate_limit", detail, s);
    if (s === 422) throw new ApiError("validation", detail, s);
    if (s === 404) throw new ApiError("not_found", detail, s);
    if (s === 503) throw new ApiError("unavailable", detail, s);
    throw new ApiError("server", detail, s);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: body === undefined ? undefined : JSON.stringify(body),
});

// --- auth ---------------------------------------------------------------------

const q = (params: Record<string, string>) => new URLSearchParams(params).toString();

export const getProjects = () => request<{ projects: string[] }>("/api/auth/projects", {}, 12_000, false);
export const getBuildings = (project: string) =>
  request<{ buildings: string[] }>(`/api/auth/buildings?${q({ project })}`, {}, 12_000, false);
/** `floors` is empty for projects that record no floor (e.g. row houses); `has_units_without_floor`
 * says some units of the building have no floor — those are listed with floor "". */
export const getFloors = (project: string, building: string) =>
  request<{ floors: string[]; floor_required: boolean; has_units_without_floor: boolean }>(
    `/api/auth/floors?${q({ project, building })}`,
    {},
    12_000,
    false,
  );
export const getUnits = (project: string, building: string, floor: string) =>
  request<{ units: string[] }>(`/api/auth/units?${q({ project, building, floor })}`, {}, 12_000, false);

export const verifyProperty = (body: PropertySelection & { mobile_last4?: string }) =>
  request<VerifyPropertyResult>("/api/auth/verify-property", json("POST", body), 12_000, false);
export const verifyOtp = (otp: string) =>
  request<{ status: string; customer: AuthMe["customer"] }>("/api/auth/verify-otp", json("POST", { otp }), 12_000, false);
export const resendOtp = () =>
  request<Pick<OtpSent, "status" | "resend_in">>("/api/auth/resend-otp", json("POST"), 12_000, false);
export const logout = () => request<{ status: string }>("/api/auth/logout", json("POST"), 12_000, false);
export const getMe = () => request<AuthMe>("/api/auth/me");

// --- customer data ------------------------------------------------------------

export const getProfile = (lang: LanguageCode) => request<CustomerProfile>(`/api/customer/profile?lang=${lang}`);
export const getHealth = () => request<HealthStatus>("/api/health", {}, 12_000, false);

// --- chat & conversations -----------------------------------------------------

export function sendChat(body: {
  message: string;
  language: LanguageSetting;
  previous_language?: LanguageCode | null;
  conversation_id?: string | null;
}): Promise<ChatApiResponse> {
  return request<ChatApiResponse>("/api/chat", json("POST", body), CHAT_TIMEOUT_MS);
}

export const listConversations = () => request<{ conversations: ConversationSummary[] }>("/api/conversations");
export const createConversation = () => request<ConversationDetail>("/api/conversations", json("POST"));
export const getConversation = (id: string) => request<ConversationDetail>(`/api/conversations/${encodeURIComponent(id)}`);
export const deleteConversation = (id: string) =>
  request<void>(`/api/conversations/${encodeURIComponent(id)}`, { method: "DELETE" });
export const editMessage = (
  conversationId: string,
  messageId: string,
  body: { content: string; language: LanguageSetting; previous_language?: LanguageCode | null },
) =>
  request<ConversationDetail>(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
    json("PATCH", body),
    CHAT_TIMEOUT_MS,
  );

/** "Helpful" / "Not helpful" on one answer. "Not helpful" sends the question for staff review. */
export const sendFeedback = (conversationId: string, messageId: string, helpful: boolean) =>
  request<StoredMessage>(
    `/api/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/feedback`,
    json("POST", { helpful }),
  );

/** Download links from chat blocks are same-origin API paths. */
export const apiUrl = (path: string) => (path.startsWith("/") ? path : `/${path}`);

// --- admin: question review ---------------------------------------------------------
// Admin calls never redirect to the customer login: a 401 here means "show the admin sign-in".

export type ReviewView = "review" | "frequent" | "disagreements" | "approved" | "rejected" | "all";

export interface ReviewQuestion {
  key: string;
  pattern: string;
  english: string | null;
  count: number;
  status: "new" | "needs_review" | "approved" | "rejected" | "ok";
  first_seen: string | null;
  last_seen: string | null;
  languages: Record<string, number>;
  signals: Record<string, number>;
  model_intent: string | null;
  rule_intent: string | null;
  final_intent: string | null;
  disagreements: number;
  learned_hits: number;
  approved_intent: string | null;
  suggested_intent: string | null;
}

export interface IntentMapping {
  id: string;
  pattern: string;
  english: string | null;
  intent: string;
  language: string | null;
  source: string | null;
  approved_at: string | null;
}

export interface ReviewStats {
  questions: number;
  patterns: number;
  needs_review: number;
  approved_mappings: number;
  top_intents: { intent: string; count: number }[];
}

const admin = <T,>(path: string, init: RequestInit = {}) => request<T>(`/api/admin${path}`, init, 12_000, false);

export const adminLogin = (key: string) => admin<void>("/login", json("POST", { key }));
export const adminLogout = () => admin<void>("/logout", json("POST"));
export const adminMe = () => admin<{ admin: boolean }>("/me");
export const adminIntents = () => admin<{ intents: { name: string; description: string }[] }>("/intents");
export const adminStats = () => admin<ReviewStats>("/stats");
export const adminQuestions = (view: ReviewView, search = "") =>
  admin<{ questions: ReviewQuestion[] }>(`/questions?${q({ view, search, limit: "200" })}`);
export const adminApprove = (key: string, intent: string) =>
  admin<ReviewQuestion>(`/questions/${encodeURIComponent(key)}/approve`, json("POST", { intent }));
export const adminReject = (key: string) => admin<ReviewQuestion>(`/questions/${encodeURIComponent(key)}/reject`, json("POST"));
export const adminMappings = () => admin<{ examples: IntentMapping[] }>("/examples");
export const adminAddMapping = (text: string, intent: string) =>
  admin<IntentMapping>("/examples", json("POST", { text, intent }));
export const adminWithdrawMapping = (id: string) => admin<void>(`/examples/${encodeURIComponent(id)}`, { method: "DELETE" });
