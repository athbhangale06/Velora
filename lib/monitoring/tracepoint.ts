import "server-only";

type TracepointSeverity = "INFO" | "WARNING" | "ERROR" | "CRITICAL";

export interface TracepointEvent {
  severity: TracepointSeverity;
  message: string;
  source: string;
  attributes?: Record<string, string | number | boolean>;
}

const DEFAULT_TRACEPOINT_URL = "https://tracepoint-api-lqtf.onrender.com";
const REQUEST_TIMEOUT_MS = 800;

/**
 * Best-effort, server-only telemetry. It never throws to the caller and sends
 * only explicitly supplied, low-sensitivity fields (never raw error objects).
 */
export async function reportTracepointEvent(
  event: TracepointEvent
): Promise<void> {
  const apiKey = process.env.TRACEPOINT_INGEST_API_KEY;
  if (!apiKey) return;

  const baseUrl = (
    process.env.TRACEPOINT_URL ?? DEFAULT_TRACEPOINT_URL
  ).replace(/\/+$/, "");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    await fetch(`${baseUrl}/api/v1/logs/batch`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Tracepoint-API-Key": apiKey,
      },
      body: JSON.stringify({
        logs: [
          {
            service_name: "velora",
            environment:
              process.env.TRACEPOINT_ENVIRONMENT ??
              (process.env.NODE_ENV === "production" ? "production" : "development"),
            severity: event.severity,
            message: event.message.slice(0, 240),
            source: event.source.slice(0, 100),
            occurred_at: new Date().toISOString(),
            attributes: event.attributes ?? {},
          },
        ],
      }),
      cache: "no-store",
      signal: controller.signal,
    });
  } catch {
    // Monitoring must never change the result of a VELORA operation.
  } finally {
    clearTimeout(timeout);
  }
}
