# Sync/reference implementation lane

Implemented and locally verified on 2026-11-30. Scope is sync/validation/reference tooling and focused tests only. No workflow, README/spec, production asset, immutable fixture or other task artifact was edited. No project commit, push, dispatch, deployment or global environment installation was performed. Existing tests create isolated disposable Git repositories/remotes as before; they do not publish this repository.

Applied skills: `trellis-before-dev` for project/spec/context loading, and `verification-planning` for the regression -> process boundary -> full-result -> publication-preservation evidence path. All implementation decisions use supplied research and local source. There was no new general web search. Real CLI runs directly acquired official fixed-SHA raw/API objects via existing Node fetch; the final offline rerun rehashed Gate 1's retained official acquisitions.

## Changed files

- `scripts/sync-lmfpd.mjs`: default differential sync and verify-only integration; strict controlled static override retained; bounded same-SHA streaming acquisition; optional reference test seam and exported verifyOnly.
- `scripts/lib/lmfpd-sync-validation.mjs`: typed/bounded inputs, full SDK result shape, finite values, diagnostic/score/probability consistency, coherent suite classification and current reference-result binding.
- `scripts/lib/lmfpd-go-reference.mjs`: immutable audited Go source closure, exact module/checksums, isolated child environment, bounded build/execution, input digest and provenance.
- `scripts/lib/lmfpd-reference-cases.mjs`: 11 stable branch/boundary raw inputs; actual same-SHA new-model raw samples when applicable, with 64 MiB reference-file and 4 MiB record limits plus bank/detector SHA binding.
- `scripts/lmfpd-reference/main.go`: thin public local Load/Analyze JSON transport, bounded input, strict JSON object, original-input SHA-256 echo. No scoring/parser/canonicalization implementation.
- `tests/sync-lmfpd-reference.test.mjs`: 11 regression tests, including explicit transport doubles clearly distinguished from real independent scorer evidence.
- `tests/sync-lmfpd.test.mjs`: synthetic timestamp-only snapshots explicitly select the existing strict `--conformance` override; immutable history and original assertions remain.

## Interface and operational contract

The CLI remains unchanged. Default sync and verify-only now require the independent reference, even when committed upstream static expected answers are current. Explicit `--conformance FILE` is strict static-only and never allows stale expected answers. Direct `verifyArtifacts(paths, { conformance })` stays strict static for immutable/offline golden checks.

Narrow test seams:

```text
sync(options, { root, build, reference = buildGoReference })
verifyOnly(options, { root, reference = buildGoReference })
verifyArtifacts(paths, { conformance, expectedVersion, allowLegacy, reference, additionalInputs })
readSource(relPath, { upstream, ref }, { maxBytes })
fetchRaw(ref, relPath, fetcher, { maxBytes })
```

`reference` for sync/verifyOnly receives `{ stage, source, readSource, bankBytes, detectorBytes, bank, detector, cases }`; it returns `{ result: { built_at, cases: [{ name, analysis }] }, provenance }`. The default receives original raw input strings and raw bank/bin, no candidate-derived decoded data or expected objects. `verifyArtifacts` owns input identity/order, full result binding, local coverage, current official golden comparisons and candidate comparisons. None of these seams is a user-selectable oracle bypass in the CLI.

Environment:

- `GO_BIN`: explicit Go executable; otherwise `go` on PATH. Stable Go >=1.23 on amd64 is accepted; tested exact toolchain is Go 1.26.11 linux/amd64. Candidate workflow should pin 1.26.11. No automatic download (`GOTOOLCHAIN=local`).
- `LMFPD_GO_CACHE`, `LMFPD_GO_MODCACHE`: optional task/job-local reusable caches. Defaults are under the owned temporary stage. Do not point these at user-global caches when reproducing the approved setup.
- Child Go processes receive isolated HOME/TMPDIR/GOPATH/cache, `GOENV=off`, `GOWORK=off`, `GOFLAGS=-mod=readonly -modcacherw`, `GOTELEMETRY=off`, `CGO_ENABLED=0`, empty checksum/private bypasses and no inherited model/GitHub credentials. The writable module-cache permission permits normal staging cleanup; module resolution/lockfiles remain read-only and checksummed. Only PATH/system-root and explicit proxy/certificate variables are inherited.
- Source closure is 12 fixed non-test SDK files plus MIT LICENSE from the selected immutable SHA. Each SDK file is capped at 512 KiB. `go.mod`/`go.sum` must identify the reviewed Go 1.23 module and exactly `github.com/klauspost/compress v1.18.4` with the original two h1 checksums. Download, `go mod verify`, module list and read-only build must all pass. Build uses `GOPROXY=off` after verified acquisition.
- Go commands/build have 120-second and 1 MiB output bounds; scoring has 30-second/32 MiB bounds; input is <=8 MiB, <=128 cases, 1-3 outputs/case, <=256 KiB per text. Source/network errors fail closed. Node fetch proxy selection still requires `NODE_USE_ENV_PROXY=1` at process start.

Only internally coherent, strictly older suites with a different base hash become `stale-inputs`. Same-time mismatches, older-time/current-base inconsistencies, future timestamps, malformed/mixed results, missing cases, input errors and nonfinite values fail. The original 12 golden case identities are a reviewed coverage floor; upstream case deletion/renaming requires review, while additional cases are accepted. Ranked model membership is compared as a set; ranked arrays are never sorted for result comparison. Old model sets may differ from current sets, including removals. All current comparisons retain the original `1e-9` scaled tolerance and complete key/null/array/rank order requirements.

## Regression results

The first new classification regression was run against the old implementation and failed because the old code had no explicit stale-suite classifier. Final command:

```bash
node --test --test-reporter=dot tests/sync-lmfpd*.test.mjs tests/lmfpd-publish*.test.mjs
```

Result: 69 tests passed, exit 0. Coverage includes immutable 63-model artifacts and original static answers, old synthetic consecutive updates and next-checkout preflight, stale/default sync acceptance with an explicit transport double, same-snapshot wrong expected rejection, malformed/mixed/future/missing cases, missing/order/nonfinite/unbound reference results, altered input digest, reference timeout/nonzero/empty/oversize, exact module/checksum closure and isolated environment, candidate non-top score/probability/order/extra-field mutation with recomputed bundle digest, verify-only read-only behavior, raw reference binding and bounded transport. Reference failure and candidate mutation reject before candidate/result publication and preserve all five isolated baseline hashes.

Also passed (exit 0): `node --check` on all four changed/new JS modules and both changed/new tests, `gofmt -d scripts/lmfpd-reference/main.go` with empty output, and `git diff --check`. After adding task-local `-modcacherw` for cleanable cache permissions, reran all 28 sync tests successfully and rebuilt/reran the real reference successfully; the earlier combined 69-test run covered the unchanged publisher/workflow files.

## Real fixed-SHA evidence

Selected immutable SHA: `e305b9bee938135804541c45b03e3a5cfeac44b9` (not a claim of latest HEAD).

1. Actual normal CLI built and published exactly five isolated files to `/tmp/opencode/lmfpd-implemented-e305-nov30-v1`; result file is the sibling `...-result.json`. Passed 38/38 checks with 24 full analysis cases at that revision, before the new-model addition. Retained source/build stage: `/tmp/opencode/lmfpd-sync-wGLAcp`.
2. Actual `--verify-only` against that isolated candidate used normal immutable acquisition, current Go SDK and the new-model addition. Passed 39/39 checks and 25 complete analyses, including 78 ranked models where applicable. Retained stage: `/tmp/opencode/lmfpd-verify-o11xeA`. It did not publish files or a result.
3. A fresh normal CLI rerun encountered raw detector timeout followed by official API HTTP 403 rate limit. It rejected before output publication; `/tmp/opencode/lmfpd-implemented-e305-nov30-v2` and its result do not exist. Retained failed stage: `/tmp/opencode/lmfpd-sync-R6SMqd`. This is acquisition failure, not a scoring discrepancy.
4. Final source/wrapper validation used `/tmp/opencode/lmfpd-implementation-offline.mjs`, which rehashes every reused source/raw file against Gate 1 `acquisition.json`, then invokes the actual new Go builder, result validator and `verifyArtifacts`. Final evidence: `/tmp/opencode/lmfpd-final-offline-sAhisV/evidence.json`, elapsed 2970 ms, including the cleanable cache-permission adjustment. Passed 39/39 checks, 25/25 complete analyses at unchanged tolerance; full source/toolchain/module provenance is retained in the JSON. All five production files, five frozen historical files and frozen original suite have equal before/after SHA-256 hashes. Earlier final-wrapper runs also passed at `/tmp/opencode/lmfpd-final-offline-dExKib/evidence.json` (2796 ms) and `/tmp/opencode/lmfpd-final-offline-GBz4nb/evidence.json` (2908 ms).

Real identity: 78 models; built_at `2026-11-29T06:23:30.572768+00:00`; raw bank hash `9535c6205893ac996371b83b6586762cb7a4ddcf1e76a100d54bec3640ff0a82`; raw bin hash `56186cb57b994d1a7d3a5f6413c8934498b5c98fe701d9f46a4ff4e92668f16c`. Final wrapper hash: `604029f28eb4d84e44c30d5a7eac10926d4082cf322571db765f3a8a082a44b4`.

New-model case: `gemini-4-neon`, absent from the original 72-model suite. Raw reference digest `aca5790fcc5e514cb34342e9d033fd2f61f548573c8bb887d87bef4e87618141`, record `cd47941e-14c3-4f73-9119-204c84e7930a`, original first-three query-01/02/03 samples. Full Go/browser objects match, decision scored, used_outputs 3, full 78-model ranking. These are original raw strings, not frequency-bin reconstructions. The approximately 20 MiB additional reference download is needed only when current bank adds models absent from the static suite.

Exact reusable final offline command (no new acquisition, no production writes):

```bash
GO_BIN=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/go/bin/go \
LMFPD_GO_CACHE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/gocache \
LMFPD_GO_MODCACHE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/gomodcache \
node /tmp/opencode/lmfpd-implementation-offline.mjs
```

Exact normal verify-only command (requires working upstream network; no output paths are written):

```bash
GO_BIN=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/go/bin/go \
LMFPD_GO_CACHE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/gocache \
LMFPD_GO_MODCACHE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/gomodcache \
NODE_USE_ENV_PROXY=1 node scripts/sync-lmfpd.mjs --verify-only \
  --artifact-root /tmp/opencode/lmfpd-implemented-e305-nov30-v1
```

## Handoff / limits

Implementation and focused checks are complete for this lane. Confidence is high for measured e305 consistency, stale-suite rejection/acceptance rules, local isolation, complete-result checks and preservation. This is cross-implementation consistency evidence, not proof of scientific identification accuracy or protection against coordinated upstream defects. Public Load uses the audited direct local branch; no network-syscall sandbox was added or claimed.

Parent still owns candidate-only Go workflow setup/tests, README/spec changes, final independent review, real genuinely different S0 -> S1 -> S2 runs and repeated-SHA no-change on those actual datasets, resolving `--latest` once at the time of refresh, and the coherent five-file production update plus loader/browser validation. The synthetic timestamp evolution tests are explicitly not a substitute for real data evolution. No Actions/live Pages success is established. All changes remain uncommitted because commit/push are outside authorization.
