import type { ChatApiResponse, DemoSummary, HealthStatus, LanguageCode, LanguageSetting } from "@/types/chat";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
const CHAT_TIMEOUT_MS = 35_000;

export class ApiError extends Error {
  constructor(
    public kind: "network" | "timeout" | "rate_limit" | "validation" | "server",
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw new ApiError("timeout", "timeout");
    throw new ApiError("network", "network");
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    let detail = "";
    try {
      detail = (await response.json())?.detail ?? "";
    } catch {
      /* ignore */
    }
    if (response.status === 429) throw new ApiError("rate_limit", detail);
    if (response.status === 422) throw new ApiError("validation", typeof detail === "string" ? detail : "");
    throw new ApiError("server", "server");
  }
  return response.json() as Promise<T>;
}

export function sendChat(body: {
  message: string;
  language: LanguageSetting;
  previous_language?: LanguageCode | null;
  history?: { role: "user" | "assistant"; content: string }[];
}): Promise<ChatApiResponse> {
  return request<ChatApiResponse>(
    "/api/chat",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    CHAT_TIMEOUT_MS,
  );
}

export const getDemoSummary = () => request<DemoSummary>("/api/demo-summary");
export const getHealth = () => request<HealthStatus>("/api/health");

/** Absolute URL for a backend path such as a PDF download link returned in a chat block. */
export const apiUrl = (path: string) => `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
