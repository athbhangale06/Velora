import { afterEach, describe, expect, it, vi } from "vitest";

const originalFetch = globalThis.fetch;

describe("TRACEPOINT reporter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.fetch = originalFetch;
    delete process.env.TRACEPOINT_INGEST_API_KEY;
    delete process.env.TRACEPOINT_URL;
    delete process.env.TRACEPOINT_ENVIRONMENT;
  });

  it("does nothing when the server credential is not configured", async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const { reportTracepointEvent } = await import("@/lib/monitoring/tracepoint");

    await reportTracepointEvent({
      severity: "ERROR",
      message: "Checkout failed",
      source: "checkout",
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends only the supplied structured event to TRACEPOINT", async () => {
    process.env.TRACEPOINT_INGEST_API_KEY = "test-secret";
    process.env.TRACEPOINT_URL = "https://tracepoint.example";
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const { reportTracepointEvent } = await import("@/lib/monitoring/tracepoint");

    await reportTracepointEvent({
      severity: "ERROR",
      message: "Unexpected checkout processing failure",
      source: "checkout",
      attributes: { operation: "place_cod_order" },
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://tracepoint.example/api/v1/logs/batch");
    expect((init.headers as Record<string, string>)["X-Tracepoint-API-Key"]).toBe(
      "test-secret"
    );
    const payload = JSON.parse(String(init.body));
    expect(payload.logs[0]).toMatchObject({
      service_name: "velora",
      severity: "ERROR",
      message: "Unexpected checkout processing failure",
      source: "checkout",
      attributes: { operation: "place_cod_order" },
    });
    expect(JSON.stringify(payload)).not.toContain("test-secret");
  });

  it("swallows transport failures so application operations are unaffected", async () => {
    process.env.TRACEPOINT_INGEST_API_KEY = "test-secret";
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("network down")) as unknown as typeof fetch;
    const { reportTracepointEvent } = await import("@/lib/monitoring/tracepoint");

    await expect(
      reportTracepointEvent({
        severity: "ERROR",
        message: "Unexpected checkout processing failure",
        source: "checkout",
      })
    ).resolves.toBeUndefined();
  });
});
