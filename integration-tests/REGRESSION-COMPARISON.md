# Offline comparison of evaluation results

The existing evaluation framework produces summary reports. The new compareRuns helper accepts selected aggregate fields (metadata, case name, pass rate, passed, threshold and trial count), plus caller-supplied dataset identity and skill version. Compare only equivalent evaluation fixtures and settings; the helper cannot verify actual fixture contents or per-case model overrides. Use synthetic or sanitized aggregate data only. It performs no model calls, transactions, automatic skill edits or deployment.

A report flags missing baseline cases, changed case settings, pass-to-fail transitions and excessive pass-rate drops. New cases are listed separately and do not constitute a comparison of prior baseline coverage.

Run: npm test --workspace revolutx-integration-tests -- compare-runs
