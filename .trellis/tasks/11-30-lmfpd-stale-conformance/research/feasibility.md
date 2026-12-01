# Gate 1: official Go / browser TypeScript feasibility

## Decision and scope

PASS on 2026-11-30: the official independently implemented Go SDK and the browser shared-TypeScript candidate agree on all 23 complete analysis objects at the existing `compareSemantic` tolerance. This establishes feasibility for Gate 2; it does not implement the repair, prove scientific identification accuracy, validate every historical snapshot, or establish cloud publication.

Only this research file was added inside the repository. All executable tooling, raw upstream files, generated bundles, inputs, results and caches are retained under:

```text
/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K
```

No application sync/validation/workflow/test source or production asset was written. No commit, push, dispatch, deployment, global installation or package-manager environment installation was performed. Existing task status was read as `in_progress`. Applied skill: `.opencode/skills/trellis-before-dev/SKILL.md`; read implement.jsonl dependencies first, then PRD/design/implementation plan, backend/shared indexes and reuse guide.

## Immutable source and raw identity

Official repository: `Ikaleio/lm-detector`. Every current browser source, Go package source, module lockfile, raw data file, suite and LICENSE was acquired at full SHA:

```text
e305b9bee938135804541c45b03e3a5cfeac44b9
```

Acquisition reused the existing exported `fetchRaw` from `scripts/sync-lmfpd.mjs`: immutable raw GitHub URL with same-SHA official contents-API fallback. `acquisition.json` records all 24 source/data files, byte sizes, SHA-256 values and individual acquisition times. Every acquired current source was rehashed after execution and matched. These were direct official artifact/API acquisitions using Node fetch, curl and GitHub CLI, not an external web-search investigation. Existing research supplied the approach; no new general documentation search was performed.

| Input | Bytes | SHA-256 |
| --- | ---: | --- |
| `data/unified_bank.json` | 15,666,763 | `9535c6205893ac996371b83b6586762cb7a4ddcf1e76a100d54bec3640ff0a82` |
| `data/shared_detector.bin` | 5,655,280 | `56186cb57b994d1a7d3a5f6413c8934498b5c98fe701d9f46a4ff4e92668f16c` |
| `data/unified_reference.jsonl` | 20,638,791 | `aca5790fcc5e514cb34342e9d033fd2f61f548573c8bb887d87bef4e87618141` |
| `sdk/conformance/analyze.json` | 246,614 | `6912e78255761716be1d39e4393606afb370940f4885a7546bddd3c80ab58fc5` |
| `sdk/go/go.mod` | 101 | `1d89c1b987172b6a97df0ea4b1c0a2f9806a3339133bf6cd3371a4df44d99a94` |
| `sdk/go/go.sum` | 179 | `5d8df2bd32c0a14c4c61d7eabbb180a3043f3551fb6f3bff4f3bbe707ee16116` |

Current bank: 78 models, built_at `2026-11-29T06:23:30.572768+00:00`; detector base SHA-256 `d44e3d8a558caa4e243fcef5766ebc24163ad347f8851404d1da6b1ab1a56702`. Raw reference digest also equals the bank's `reference_sha256`. Existing independent binary, bank and detector validators passed before scoring, and the candidate decoder's complete object matched the independent binary decoder.

Original upstream suite: 13 inputs, built_at `2026-11-17T19:37:59.839365+00:00`, maximum expected ranking length 72. Its original bytes were retained. Only its input cases were used for current scoring; its stale expected objects were neither rewritten nor used as the current oracle. Gate 2 must still implement rigorous stale-suite classification; this experiment is not that validator.

## Local tools and module verification

`command -v go` returned no path. Explicit checks found no Go at `/usr/local/go/bin/go`, `/usr/lib/go/bin/go`, `/usr/lib/go-{1.23,1.24,1.25,1.26}/bin/go`, `/opt/go/bin/go`, `/home/jie/.go/bin/go`, or existing managed Go directories under mise/asdf and `/home/jie/sdk`. This is an availability check of PATH/common locations, not proof that no Go exists anywhere on the system.

Downloaded official `https://go.dev/dl/?mode=json` metadata to `go-downloads.json`, then its listed `go1.26.11.linux-amd64.tar.gz` archive through `https://go.dev/dl/go1.26.11.linux-amd64.tar.gz`. Verified the full archive before extraction:

```text
Go: go version go1.26.11 linux/amd64
Archive bytes: 66999944
Archive SHA-256: 9849f4e04ee35303714e34fbc3ac8ab44ea3e448a95aa182f91e3b9b79c710ec
Node: v24.16.0
esbuild: 0.28.2
```

The toolchain lives at `STAGE/go`. Builds used local PATH/GOROOT/GOCACHE/GOMODCACHE/GOPATH, `GOTOOLCHAIN=local`, `GOENV=off`, `GOWORK=off`, `GOFLAGS=-mod=readonly`, `GOTELEMETRY=off`; no persisted user config was changed. Dependency acquisition used `GOPROXY=https://proxy.golang.org`, `GOSUMDB=sum.golang.org`, and empty private/no-sum bypasses. Once cached, builds used `GOPROXY=off`.

Retained unmodified same-SHA `go.mod` and `go.sum`. Exact module identity is `github.com/Ikaleio/lm-detector/sdk/go`, Go directive `1.23`. `go list -m all` contained only that module and its upstream-declared dependency:

```text
github.com/klauspost/compress v1.18.4
  h1:RPhnKRAQ4Fh8zU2FY/6ZFDwTVTxgJ/EMydqSTzE9a2c=
github.com/klauspost/compress v1.18.4/go.mod
  h1:R0h/fSBs8DE4ENlcrlib3PsXS61voFxhIs2DeRhCvJ4=
```

`go mod download -json` returned those exact checksums. `go mod verify` returned `all modules verified`; source lockfile hashes remained unchanged. No `go get`, `go mod tidy` or module update was used. Full command output and cached module paths are in `evidence.json`.

Used the existing reviewed npx-cache binary directly, avoiding npx cache/log writes or package installation:

```text
/home/jie/.npm/_npx/fd45a72a545557e9/node_modules/@esbuild/linux-x64/bin/esbuild
```

## Independence and execution

Thin wrapper: `STAGE/upstream/sdk/go/cmd/gate1/main.go`. It decodes one JSON input object, passes a single absolute local data directory to public `lmfpd.Load(ctx, lmfpd.LoadOptions{Sources: []string{dataDir}})`, calls public `Analyze(outputs, strict)`, and JSON-encodes the unmodified full Analysis objects plus case names and BuiltAt. Errors propagate to nonzero exit. The wrapper contains no parsing/scoring/default/ranking/canonicalization logic.

The audited local-source Load branch calls `readDir` directly, loading the original bank and bin. Neither `Detect` nor any remote model request API is called; model credentials are not needed. Module/source download is separate from scoring. This is source-path and call-path evidence; network syscalls were not independently traced or sandbox-blocked during scoring.

The browser candidate uses the same six shared source files, four-export entry and esbuild `--bundle --format=iife --global-name=LMFPD --target=es2020` configuration as existing sync. The internal production build helper is not exported, so only its minimal entry/build invocation was reproduced in staging. Execution reused existing `prepareOutputs`, `canonicalAnalysis`, `compareSemantic`, `validateDetectorBinary`, `validateBank`, `validateDetector` and historical `verifyArtifacts`; no algorithms or tolerances were changed.

Complete results are retained separately in `go-results.json` and `browser-results.json`. Comparison preserves every key, null, array entry/order, ranking score/probability, calibration, diagnostic, sequence, evidence and model version. It uses exactly:

```text
abs(a-b) <= 1e-9 * max(1, abs(a), abs(b))
```

Aggregate comparison inspected 2,498 numbers, 536 null values, 46 arrays and 8,854 object fields. Maximum absolute difference: `8.881784197001252e-16` at `upstream/scored-claude-sonnet-4.6.results[0].score`. Maximum scaled difference: `8.049116928532385e-16` at `local/boundary-55pct-at.results[32].score`. These are ordinary within-tolerance differences, not byte-identical floats. There were zero semantic mismatches.

## Case results

Every row below passed complete semantic comparison. Ranking counts are 78 for scored/partial and zero otherwise.

| Case | Decision | Used | Ranked |
| --- | --- | ---: | ---: |
| upstream/scored-claude-haiku-4.5 | scored | 3 | 78 |
| upstream/scored-claude-sonnet-4.6 | scored | 3 | 78 |
| upstream/scored-claude-sonnet-5 | scored | 3 | 78 |
| upstream/scored-claude-opus-4.6 | scored | 3 | 78 |
| upstream/scored-claude-opus-4.7 | scored | 3 | 78 |
| upstream/scored-claude-opus-4.8 | scored | 3 | 78 |
| upstream/partial-two | partial | 2 | 78 |
| upstream/partial-one | partial | 1 | 78 |
| upstream/truncated | scored | 3 | 78 |
| upstream/strict-two | unscorable | 2 | 0 |
| upstream/unscorable-short | unscorable | 0 | 0 |
| upstream/partial-issue-40 | partial | 1 | 78 |
| upstream/not-model-sorted | not_model | 3 | 0 |
| local/strict-three | scored | 3 | 78 |
| local/strict-short | unscorable | 2 | 0 |
| local/strict-overlength | scored | 3 | 78 |
| local/relaxed-overlength | scored | 3 | 78 |
| local/boundary-79 | unscorable | 0 | 0 |
| local/boundary-80 | partial | 1 | 78 |
| local/boundary-55pct-below | unscorable | 0 | 0 |
| local/boundary-55pct-at | partial | 1 | 78 |
| local/boundary-55pct-above | partial | 1 | 78 |
| local/new-model-qwen4-max | scored | 3 | 78 |

79/80 cases use expected_count 100. The 55% cases use expected_count 201, so ceil(201 * .55) = 111; 110 is rejected and 111/112 accepted. Rejected short texts become empty before diagnostics in both implementations, as required by their SDK preprocessing. Strict-overlength retains original parsed lengths; relaxed-overlength truncates each to 100. The observed official strict behavior does not require exact expected_count when three outputs meet their minimum; do not introduce a different strictness algorithm during integration.

New-model case uses `qwen4-max`, absent from the stale 72-model expected set and the historical 63-model snapshot. Its input text/count pairs are unchanged first-three raw samples from `data/unified_reference.jsonl`, record `d2a36921-c752-44ba-b338-b7a5d2767d8c`, sample suffixes `query-01`, `query-02`, `query-03`. Each parsed frequency histogram was verified equal to the corresponding original bank `frequency_references` row. Thus no sequence was synthesized from a histogram. Both implementations produced full 78-model rankings with prediction `qwen4-max`.

## Historical boundary and preservation

Fetched `sdk/go/go.mod`, `lmfpd.go`, `data.go` from both `1e58ed83c1cde17f88cba89560ad4d083042ae92` and `573be9074d5036ce08710ccd6ed4da45e983c707`. All three files at both SHAs were byte-identical to e305, including public Load/Sources/Analyze contracts and direct local-file branch. This establishes interface availability; it does not claim every SDK file or historical dataset is identical or that both historical SDKs were built.

Existing strict frozen verification passed all 12 original `analyze-supported.json` cases against the 63-model supported artifacts using `verifyArtifacts`. It also passed binary/schema/binding/hash/MIT/export/challenge/parser/decoder checks. The five production files, five supported fixture files and frozen suite were SHA-256 hashed before and after; all 11 bytesets were unchanged. Frozen suite digest remains `7bdd3ab697de6b1a2600d7dc19103380c10139abfd6f0db8e92a03141ad0ce73`; complete manifests are `preservation-before.json` / `preservation-after.json` and match the immutable hashes in the existing test source.

## Commands, timings and reuse

Run from `/home/jie/project/apitest`:

```bash
STAGE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K
node "$STAGE/run-gate1.mjs"
node "$STAGE/finalize-evidence.mjs"
```

These scripts use only staged raw files and the already cached dependency/esbuild; they need no fresh source or model request. `run-gate1.mjs` sets the full local Go environment, verifies modules/module list, runs `go build -mod=readonly -trimpath -o STAGE/go-reference ./cmd/gate1`, builds the browser bundle, emits inputs/results/summary, verifies all cases plus branch expectations, and checks historical/preservation evidence. Reference execution is bounded to 30 seconds and 16 MiB; Go build is bounded to 60 seconds. `finalize-evidence.mjs` records numerical metrics, uses a separate build cache for the measured cold build, verifies module/download records and confirms the second binary reproduces the full original Go result.

If reacquisition is necessary, `NODE_USE_ENV_PROXY=1 node "$STAGE/acquire.mjs"` restores fixed-SHA package/browser/data files; `NODE_USE_ENV_PROXY=1 node "$STAGE/acquire-reference.mjs"` restores raw reference examples. The latter inspection script prints a large upstream sample; prefer the already retained raw file or suppress its stdout during reuse. No reacquisition is needed for ordinary reruns. Acquisition scripts require network; validation scripts can use existing caches. Keep staging/toolchain/caches intact for the implementation lane.

Measured wall times on this host:

| Operation | Time |
| --- | ---: |
| Go archive acquisition | approximately 20.9 s |
| Raw bank acquisition | 1.886 s |
| Raw detector acquisition | 3.341 s |
| Raw reference acquisition | 1.974 s |
| Cold Go build, fresh dedicated GOCACHE, dependency already cached | 7.378 s |
| Cached Go verification/module listing/build | 0.639 s |
| Browser esbuild | 0.013 s |
| Go local Load + all 23 analyses + JSON process | 0.183 s |
| Browser all 23 analyses | 0.432 s |
| Historical strict verification | 0.821 s |
| Cold-build binary Load + 23 analyses, reproduced full results | 0.177 s |

An initial harness run passed an ArrayBuffer to the browser decoder, which expects Uint8Array; it stopped before scoring. Fixed only the staging call to pass the original Buffer/Uint8Array. The subsequent complete run passed. No scorer or comparator change was needed. The first attempt had already populated the normal Go build cache; the independent fresh-cache measurement above avoids calling that warm build a cold build.

## Handoff

Evidence strength: high for measured e305 cross-implementation parity and unchanged frozen/production bytes. Conclusion: Gate 1 passes at the existing tolerance. Recommendation: proceed to Gate 2 with the retained wrapper/source/data/cache as experiment assets, then productionize bounded acquisition and independent-reference validation with failing regressions first.

Remaining work is explicitly outside this lane: rigorous suite shape/staleness/mixed-binding classification; hostile/failing reference and candidate mutation tests; sync/verify-only integration; candidate-only workflow setup; genuine S0 -> S1 -> S2 real-data transitions; failure-preservation regressions; spec/documentation updates; coherent local production refresh after those gates. Historical API presence does not replace the later real-snapshot runs. No remote success is claimed. Changes remain uncommitted because commit/push were not authorized.
