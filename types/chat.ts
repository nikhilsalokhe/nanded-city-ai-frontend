export type LanguageCode = "en" | "mr" | "hi";
export type LanguageSetting = "auto" | LanguageCode;

export type ChatSource = "verified-demo-data" | "ai-assisted-demo-data" | "assistant-guidance";

export interface CustomerDetails {
  customer_name: string;
  project_name: string | null;
  building_name: string | null;
  unit_name: string | null;
  booking_date: string | null;
}

export interface BreakupItem {
  particular: string;
  amount: string;
  amount_display: string;
}

export interface BookingBreakup {
  items: BreakupItem[];
  count: number;
  total: string;
  total_display: string;
}

export interface ScheduleEntry {
  index: number;
  kind: "installment" | "charge";
  title: string | null;
  description: string | null;
  milestone: string | null;
  percentage: string | null;
  amount_display: string | null;
  gst_display: string | null;
  schedule_date: string | null;
  due_date: string | null;
  demand_date: string | null;
}

export interface PaymentSchedule {
  entries: ScheduleEntry[];
  count: number;
  installment_count: number;
  charge_count: number;
  has_confirmed_due_dates: boolean;
  totals?: Record<"installments" | "charges" | "all", ScheduleTotals>;
}

export interface ScheduleTotals {
  amount_display: string;
  gst: string;
  gst_display: string;
  total_display: string;
  count: string;
}

export interface Receipt {
  is_latest?: boolean;
  receipt_number: string | null;
  receipt_date: string | null;
  payment_mode: string | null;
  bank_name: string | null;
  amount_display: string;
  narration: string | null;
}

export interface ReceiptSummary {
  count: number;
  total_display: string;
  latest: Receipt | null;
}

export interface FactsRow {
  label: string;
  value: string;
  emphasis?: boolean;
  op?: "+" | "−" | "=" | "÷" | null;
}

export interface FactsData {
  title: string;
  rows: FactsRow[];
  note?: string | null;
  /** Calculation status from the backend engine, with its label in the reply language. */
  status?: "verified" | "partial" | "unavailable";
  status_label?: string;
}

export interface DownloadItem {
  kind: "receipt" | "demand";
  number: string | null;
  ref_no?: string | null;
  date: string | null;
  amount_display: string;
  description: string | null;
  url: string;
  filename: string;
  demonstration_copy?: boolean;
  sample?: boolean;
}

export type ChatBlock =
  | { type: "facts"; data: FactsData }
  | { type: "property"; data: CustomerDetails }
  | { type: "booking_breakup"; data: BookingBreakup }
  | { type: "payment_schedule"; data: PaymentSchedule }
  | { type: "receipts"; data: { receipts: Receipt[]; summary: ReceiptSummary } }
  | { type: "receipt"; data: Receipt }
  | { type: "receipt_summary"; data: ReceiptSummary }
  | { type: "documents"; data: { items: DownloadItem[] } }
  | { type: "notice"; data: { tone: "info" | "warning"; text: string } }
  | { type: "suggestions"; data: Record<string, never> };

export interface StoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string | null;
  edited_at: string | null;
  language: LanguageCode | null;
  romanized?: boolean;
  source?: ChatSource | null;
  intent?: string | null;
  blocks: ChatBlock[];
  feedback?: Feedback | null;
}

export interface ChatApiResponse {
  answer: string;
  source: ChatSource;
  language: LanguageCode;
  romanized: boolean;
  intent: string;
  blocks: ChatBlock[];
  conversation_id: string;
  user_message: StoredMessage;
  assistant_message: StoredMessage;
}

export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string | null;
  updated_at: string | null;
  message_count: number;
}

export interface ConversationDetail extends ConversationSummary {
  messages: StoredMessage[];
}

export type Feedback = "helpful" | "unhelpful";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  language?: LanguageCode;
  romanized?: boolean;
  source?: ChatSource;
  blocks?: ChatBlock[];
  error?: boolean;
  retryOf?: string;
  editedAt?: number | null;
  /** id stored on the server (user messages can be edited once saved) */
  serverId?: string;
  pending?: boolean;
  /** the customer's verdict on an answer */
  feedback?: Feedback | null;
}

export interface CustomerProfile {
  customer: CustomerDetails & { floor_name?: string | null };
  receipt_count: number;
  payment_schedule_count: number;
  demand_count: number;
  document_count: number;
  maintenance_count: number;
  support_ticket_count: number;
}

export interface HealthStatus {
  status: string;
  project: string;
  llm_configured: boolean;
  model: string;
  demo_mode?: boolean;
  mongodb?: { connected: boolean; database: string; customer_records?: number };
}

export interface PropertySelection {
  project: string;
  /** Omitted when signing in with project + typed unit number. */
  building?: string;
  floor?: string;
  unit: string;
}

export interface OtpSent {
  status: "otp_sent";
  masked_mobile: string;
  masked_email: string;
  property: PropertySelection;
  resend_in: number;
  otp_length: number;
  demo_mode: boolean;
  demo_notice?: string;
  demo_otp?: string;
}

export interface NeedsVerification {
  status: "needs_verification";
  field: "mobile_last4";
  message: string;
}

export type VerifyPropertyResult = OtpSent | NeedsVerification;

export interface AuthMe {
  customer: {
    customer_name: string;
    project_name: string;
    building_name: string;
    floor_name: string;
    unit_name: string;
    masked_mobile: string;
  };
  demo_mode: boolean;
}
