import type { EvalResult, RunMetadata } from "./types.js";

type Case = Pick<EvalResult, "name" | "passRate" | "passed" | "threshold" | "trialCount">;
type Metadata = Pick<RunMetadata, "model" | "judgeModel" | "embeddingProvider" | "embeddingModel" | "repetitions" | "passThreshold">;

export interface ComparableRun {
  datasetId: string;
  skillVersion: string;
  metadata: Metadata;
  results: readonly Case[];
}

export interface Regression {
  name: string;
  reason: "missing" | "pass-rate-drop" | "previously-passing-failed" | "incomparable";
}

/** Offline comparison of sanitized aggregate reports. No model or tool calls.
 * Dataset identity and fixture equivalence are the caller's responsibility.
 */
export function compareRuns(
  baseline: ComparableRun,
  candidate: ComparableRun,
  maxPassRateDrop = 0,
) {
  if (!Number.isFinite(maxPassRateDrop) || maxPassRateDrop < 0 || maxPassRateDrop > 1) {
    throw new RangeError("maxPassRateDrop must be between 0 and 1");
  }
  if (!baseline.datasetId || baseline.datasetId !== candidate.datasetId) {
    throw new Error("Evaluation datasets differ");
  }
  if (!baseline.skillVersion || !candidate.skillVersion) {
    throw new Error("Skill versions are required");
  }
  const keys: (keyof Metadata)[] = [
    "model", "judgeModel", "embeddingProvider", "embeddingModel",
    "repetitions", "passThreshold",
  ];
  if (keys.some((key) => baseline.metadata[key] !== candidate.metadata[key])) {
    throw new Error("Evaluation configuration differs");
  }
  const index = (cases: readonly Case[]) => {
    const map = new Map<string, Case>();
    for (const item of cases) {
      if (!item.name || map.has(item.name)) throw new Error("Invalid or duplicate case");
      if (!Number.isFinite(item.passRate) || item.passRate < 0 || item.passRate > 1 ||
          !Number.isFinite(item.threshold) || item.threshold < 0 || item.threshold > 1 ||
          !Number.isSafeInteger(item.trialCount) || item.trialCount <= 0) {
        throw new Error("Invalid evaluation result");
      }
      map.set(item.name, item);
    }
    return map;
  };
  const before = index(baseline.results);
  const after = index(candidate.results);
  if (!before.size) throw new Error("Empty baseline");
  const regressions: Regression[] = [];
  for (const [name, old] of before) {
    const next = after.get(name);
    if (!next) {
      regressions.push({ name, reason: "missing" });
    } else if (old.threshold !== next.threshold || old.trialCount !== next.trialCount) {
      regressions.push({ name, reason: "incomparable" });
    } else if (old.passed && !next.passed) {
      regressions.push({ name, reason: "previously-passing-failed" });
    } else if (old.passRate - next.passRate > maxPassRateDrop + Number.EPSILON) {
      regressions.push({ name, reason: "pass-rate-drop" });
    }
  }
  return {
    baselineVersion: baseline.skillVersion,
    candidateVersion: candidate.skillVersion,
    passed: regressions.length === 0,
    regressions: regressions.sort((a, b) => a.name.localeCompare(b.name)),
    newCases: [...after.keys()].filter((name) => !before.has(name)).sort(),
  };
}
