import { describe, expect, it } from "vitest";
import { tickerFreshness, tickerFreshnessSchema } from "../src/shared/ticker-freshness.js";

describe("ticker freshness", () => {
  const now = 1700000001000;
  it("distinguishes fresh and stale response metadata at the boundary", () => {
    const fresh = tickerFreshness(now - 1000, now, 1000, 2);
    expect(fresh.status).toBe("fresh");
    expect(fresh.ageMs).toBe(1000);
    expect(tickerFreshness(now - 1001, now, 1000, 2).status).toBe("stale");
    expect(tickerFreshnessSchema.parse(fresh)).toEqual(fresh);
  });
  it("does not invent provider timestamps or treat empty data as fresh", () => {
    expect(tickerFreshness(undefined, now, 1000, 2)).toMatchObject({
      status: "unknown", ageMs: null, sourceTimestampMs: null,
    });
    expect(tickerFreshness(now, now, 1000, 0).status).toBe("unknown");
  });
  it("does not conceal future timestamps", () => {
    expect(tickerFreshness(now + 1, now, 1000, 1)).toMatchObject({
      status: "future", ageMs: null,
    });
  });
  it("rejects invalid observation parameters", () => {
    expect(() => tickerFreshness(now, now, -1, 1)).toThrow();
  });
});
