# Upstream independent-reference investigation

## Method and confidence

Librarian session `ses_dd33f84f9ffeIG3VgPmxLpGRIa` inspected public GitHub source, commit history, and data objects on 2026-11-30. The parent additionally read the failure-SHA Go module and public API through `gh api`. No upstream code was executed, no dependencies were installed, and no application files were changed.

Actual tools: GitHub CLI and official GitHub content. GrokSearch was attempted but timed out after 60 seconds and supplied no evidence. This is a narrow upstream source investigation, so unrelated repository searches and popularity comparisons are not relevant.

Confidence is high for source structure, stale data relationships, and implementation independence; runtime agreement and operational cost remain unmeasured.

## Fixed snapshots

- Failing SHA: `e305b9bee938135804541c45b03e3a5cfeac44b9`.
- Latest SHA observed: `2033f1769ed57c1243b47fc65e60323dfe64dee8`, commit time `2026-11-30T04:23:36Z`, two commits ahead. Its relevant data and scoring sources are unchanged from the failing SHA. Resolve latest again at implementation time; do not assume this remains HEAD.
- `sdk/conformance/analyze.json`: built_at `2026-11-17T19:37:59.839365+00:00`, 13 cases, ranked expected entries cover 72 models.
- `data/unified_bank.json`: built_at `2026-11-29T06:23:30.572768+00:00`, 78 models.
- `data/shared_detector.bin`: same bank build, 78 model IDs, 5,655,280 bytes.
- Old expected base SHA: `43365ad0fbc329deade495474d1b27fe163ebe00b54c5ad943dedc1785236d3d`.
- Current detector base SHA: `d44e3d8a558caa4e243fcef5766ebc24163ad347f8851404d1da6b1ab1a56702`.
- Raw bank SHA-256: `9535c6205893ac996371b83b6586762cb7a4ddcf1e76a100d54bec3640ff0a82`.
- Raw bin SHA-256: `56186cb57b994d1a7d3a5f6413c8934498b5c98fe701d9f46a4ff4e92668f16c`.

Fixed evidence:

- https://github.com/Ikaleio/lm-detector/blob/e305b9bee938135804541c45b03e3a5cfeac44b9/data/unified_bank.json
- https://github.com/Ikaleio/lm-detector/blob/e305b9bee938135804541c45b03e3a5cfeac44b9/sdk/conformance/analyze.json
- https://github.com/Ikaleio/lm-detector/blob/e305b9bee938135804541c45b03e3a5cfeac44b9/data/shared_detector.bin
- https://github.com/Ikaleio/lm-detector/compare/e305b9bee938135804541c45b03e3a5cfeac44b9...2033f1769ed57c1243b47fc65e60323dfe64dee8

## Why generated answers lag

`sdk/scripts/generate.ts:1-8,101-135` imports the TypeScript SDK and writes results from `detector.analyze`. The data publishing workflow builds and loads data but does not regenerate conformance or run all SDK checks; cross-language checks run in the SDK tag-release workflow. The latest conformance edit was commit `33fb43f26670be0ed7817ab13e5c4c4731ccb76a`, 2026-11-18. A prior commit also explicitly repaired fixtures generated for another data build. This supports a workflow gap; it does not establish a maintainer's personal reason.

- https://github.com/Ikaleio/lm-detector/blob/e305b9bee938135804541c45b03e3a5cfeac44b9/sdk/scripts/generate.ts
- https://github.com/Ikaleio/lm-detector/blob/e305b9bee938135804541c45b03e3a5cfeac44b9/.github/workflows/publish-data.yml
- https://github.com/Ikaleio/lm-detector/blob/e305b9bee938135804541c45b03e3a5cfeac44b9/.github/workflows/publish-sdk.yml
- https://github.com/Ikaleio/lm-detector/commit/504183fa6d9e92e6f58fd23c31ea21ea0b63742b

## Official implementation comparison

| Implementation | Independent code | Runtime/dependencies | Assessment |
| --- | --- | --- | --- |
| Go | `codec.go`, `features.go`, `ranker.go`, `analysis.go` | Go >=1.23; `github.com/klauspost/compress v1.18.4` in go.mod/go.sum | Preferred: small dependency surface, explicit JS-compatible numerical behavior. |
| Python | `_codec.py`, `_features.py`, `_ranker.py` | Python >=3.10, httpx[socks], NumPy, zstandard; package imports prevent treating public API as NumPy-only | Valid alternative; larger environment and numerical-runtime surface. |
| Rust | `codec.rs`, `features.rs`, `ranker.rs` | edition 2024; eight direct dependencies and substantial lockfile closure | Valid alternative; greater build/dependency cost. |
| TypeScript | `sdk/ts/src/analysis.ts:1-35` imports shared core | Same shared algorithm as candidate | Not independent enough for the sole reference. |

All three independent implementations are ports of the same algorithm. Agreement demonstrates cross-implementation consistency, not scientific accuracy or absence of common upstream design flaws. Root LICENSE is MIT, Copyright (c) 2026 xqy2006; preserve notice when reusing source. Dependency lock/checksum verification remains mandatory.

## Go public contract

Module: `github.com/Ikaleio/lm-detector/sdk/go`.

```go
detector, err := lmfpd.Load(ctx, lmfpd.LoadOptions{Sources: []string{dataDir}})
analysis, err := detector.Analyze(outputs, strict)
builtAt := detector.BuiltAt()
```

`dataDir` contains the unmodified same-SHA bank and bin. A single local source uses direct file loading, with no default remote URL or background refresh. Call neither Detect nor any model-request API.

- `sdk/go/lmfpd.go:108-130`: all Analysis JSON fields are present, including null values and empty result arrays.
- `sdk/go/lmfpd.go:187-209`: 1-3 outputs, positive safe-integer expected_count; relaxed truncation and short-output handling.
- `sdk/go/data.go:60-92,270-283`: local-source loading.
- `sdk/go/codec.go:183-230`: own byte-plane float32 decoder.
- `sdk/go/analysis.go:40-45,66-132`: canonical defaults, stable descending ranking, decision branches.
- `sdk/go/ranker.go:214-292`: sequence gate, calibration/provenance; scoring uses float64 arithmetic with intentional JS parity.
- `sdk/go/cmd/conformance/main.go:43-90`: complete JSON comparison, tolerance `abs(a-b) <= 1e-9 * max(1, abs(a), abs(b))`.

Source base: https://github.com/Ikaleio/lm-detector/tree/e305b9bee938135804541c45b03e3a5cfeac44b9/sdk/go

The wrapper must only parse validated input, load local data, call Analyze, emit full results, and propagate errors. It must not implement a second local adapter for scoring, parsing, ranking, defaults, or canonicalization.

## Proposed evidence path

1. Freeze historical 63-model golden fixtures unchanged.
2. Resolve one SHA for raw data, source, SDK and upstream input cases.
3. Strictly validate original suite shape, inputs, and its internal old-snapshot consistency. Classify only coherent older snapshots as stale; malformed or mixed suites fail.
4. Compute full results using the independent official Go implementation on current raw data.
5. Compare candidate outputs for every case and every key/order/score. Matching current official expected answers remain an additional mandatory gate.
6. Add locally owned deterministic branch/boundary cases; compare their outputs across implementations without supplying candidate-derived expected values.
7. Record source SHA, bank/bin hashes, toolchain and reference-source identity outside the five-file publication artifact.

Real snapshots for acceptance: frozen `1e58ed83c1cde17f88cba89560ad4d083042ae92`, intermediate `573be9074d5036ce08710ccd6ed4da45e983c707`, and failing `e305b9bee938135804541c45b03e3a5cfeac44b9`. Their exact data transitions and SDK availability must be checked in the runtime experiment. Latest `2033...` has the same data as failing `e305...`, so it cannot substitute for a second genuinely changed dataset.

## Remaining runtime questions

- Measure all-field agreement at the existing tolerance; never relax it silently.
- Confirm supported historical snapshots have a compatible official reference implementation; frozen golden validation remains available even if old SDKs are absent.
- Select and record a supported exact Go toolchain during implementation; do not install globally. Research found no `go` in PATH but did not establish it is uninstalled.
- Run a small real-data feasibility check before broad implementation. If a genuine cross-implementation discrepancy appears, investigate and revise the plan instead of weakening gates.
