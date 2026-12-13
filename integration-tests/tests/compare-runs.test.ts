import { describe, expect, it } from "vitest";
import { compareRuns, type ComparableRun } from "../src/eval-framework/compare-runs.js";

const metadata = {
  model: "fixture", judgeModel: "fixture", embeddingProvider: "fixture",
  embeddingModel: "fixture", repetitions: 4, passThreshold: 0.75,
};
const run = (results: ComparableRun["results"], skillVersion = "v1"): ComparableRun =>
  ({ datasetId: "synthetic-v1", skillVersion, metadata, results });
const entry = (name: string, passRate: number) =>
  ({ name, passRate, passed: passRate >= 0.75, threshold: 0.75, trialCount: 4 });

describe("offline evaluation regression comparison", () => {
  it("reports missing cases, failed prior successes, and new cases", () => {
    const result = compareRuns(
      run([entry("a", 1), entry("b", 1)]),
      run([entry("a", 0.5), entry("c", 1)], "v2"),
    );
    expect(result.passed).toBe(false);
    expect(result.regressions).toEqual([
      { name: "a", reason: "previously-passing-failed" },
      { name: "b", reason: "missing" },
    ]);
    expect(result.newCases).toEqual(["c"]);
  });
  it("supports a bounded pass rate drop", () => {
    const before = run([entry("a", 1)]);
    const after = run([entry("a", 0.75)], "v2");
    expect(compareRuns(before, after, 0.25).passed).toBe(true);
    expect(compareRuns(before, after, 0.1).passed).toBe(false);
  });
  it("rejects incompatible datasets and duplicate names", () => {
    const before = run([entry("a", 1)]);
    expect(() => compareRuns(before, { ...before, datasetId: "other" })).toThrow();
    expect(() => compareRuns(before, run([entry("a", 1), entry("a", 1)]))).toThrow();
    expect(() => compareRuns(run([]), before)).toThrow();
  });
  it("flags changed case thresholds rather than comparing them", () => {
    const before = run([entry("a", 1)]);
    const after = run([{ ...entry("a", 1), threshold: 0.5 }]);
    expect(compareRuns(before, after).regressions[0].reason).toBe("incomparable");
  });
});
