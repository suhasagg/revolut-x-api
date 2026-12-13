import { z } from "zod";

export const tickerFreshnessSchema = z.object({
  source: z.literal("get_tickers.metadata.timestamp"),
  sourceTimestampMs: z.number().nullable(),
  receivedAtMs: z.number(),
  ageMs: z.number().nonnegative().nullable(),
  status: z.enum(["fresh", "stale", "unknown", "future"]),
  rowCount: z.number().int().nonnegative(),
});

export function tickerFreshness(
  sourceTimestamp: unknown,
  receivedAtMs: number,
  maxAgeMs: number,
  rowCount: number,
): z.infer<typeof tickerFreshnessSchema> {
  if (!Number.isSafeInteger(receivedAtMs) || receivedAtMs < 0 ||
      !Number.isSafeInteger(maxAgeMs) || maxAgeMs < 0 ||
      !Number.isSafeInteger(rowCount) || rowCount < 0) {
    throw new RangeError("Invalid observation parameters");
  }
  const sourceTimestampMs =
    typeof sourceTimestamp === "number" && Number.isSafeInteger(sourceTimestamp) && sourceTimestamp > 0
      ? sourceTimestamp : null;
  const ageMs = sourceTimestampMs !== null && sourceTimestampMs <= receivedAtMs
    ? receivedAtMs - sourceTimestampMs : null;
  return {
    source: "get_tickers.metadata.timestamp",
    sourceTimestampMs,
    receivedAtMs,
    ageMs,
    status: sourceTimestampMs === null || rowCount === 0 ? "unknown"
      : ageMs === null ? "future" : ageMs > maxAgeMs ? "stale" : "fresh",
    rowCount,
  };
}
