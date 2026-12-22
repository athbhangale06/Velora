export type NotificationChannel = "IN_APP" | "EMAIL" | "PUSH" | "SMS" | "WHATSAPP";

export type NotificationCategory =
  | "ORDER"
  | "PAYMENT"
  | "RETURN"
  | "ACCOUNT_SECURITY"
  | "SUPPORT"
  | "MARKETING";

export interface NotificationPreferenceMap {
  [key: string]: boolean;
}

export interface NotificationDraft {
  profileId: string;
  channel: NotificationChannel;
  category: NotificationCategory;
  title: string;
  body: string;
  idempotencyKey: string;
}

export interface EmailProvider {
  send(params: { to: string; subject: string; text: string; html?: string }): Promise<{
    ok: boolean;
    providerId?: string;
    error?: string;
  }>;
}

export interface SmsProvider {
  send(params: { to: string; templateId: string; variables: Record<string, string> }): Promise<{
    ok: boolean;
    error?: string;
  }>;
}

export interface WhatsAppProvider {
  send(params: { to: string; templateName: string; variables: string[] }): Promise<{
    ok: boolean;
    error?: string;
  }>;
}

const MANDATORY_CATEGORIES: ReadonlySet<NotificationCategory> = new Set([
  "ACCOUNT_SECURITY",
]);

export function shouldSendNotification(
  category: NotificationCategory,
  channel: NotificationChannel,
  preferences: NotificationPreferenceMap,
  marketingOptIn = false
): boolean {
  if (MANDATORY_CATEGORIES.has(category) && (channel === "EMAIL" || channel === "IN_APP")) {
    return true;
  }
  if (category === "MARKETING" && !marketingOptIn) {
    return false;
  }
  const key = `${category}:${channel}`;
  if (key in preferences) {
    return Boolean(preferences[key]);
  }
  // Default: IN_APP and EMAIL on for transactional categories, SMS/WHATSAPP/PUSH opt-in
  if (category === "MARKETING") return false;
  return channel === "IN_APP" || channel === "EMAIL";
}

export function computeNextRetryDelayMs(attempt: number): number {
  const safeAttempt = Math.max(1, Math.min(7, attempt));
  return Math.min(60 * 60 * 1000, 60_000 * 2 ** (safeAttempt - 1));
}

export function buildOrderPlacedNotifications(params: {
  profileId: string;
  orderNumber: string;
  totalInr: number;
}): NotificationDraft[] {
  const title = `Order ${params.orderNumber} placed`;
  const body = `Your Cash on Delivery order (${params.orderNumber}) for ₹${params.totalInr.toLocaleString("en-IN")} has been placed.`;

  return [
    {
      profileId: params.profileId,
      channel: "IN_APP",
      category: "ORDER",
      title,
      body,
      idempotencyKey: `order-placed:${params.orderNumber}:in-app`,
    },
    {
      profileId: params.profileId,
      channel: "EMAIL",
      category: "ORDER",
      title,
      body,
      idempotencyKey: `order-placed:${params.orderNumber}:email`,
    },
  ];
}
