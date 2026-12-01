# LMFPD Snapshot Auto-Sync

## 1. Scope / Trigger

This covers upstream acquisition, validation, five-file publication, Pages and browser snapshots.
Apply to CLI/schema/permissions/deploy/cache changes; counts/sizes may evolve. Failed candidates preserve the site.

## 2. Signatures

Run from the repository root; replace `SHA` with a full 40-hex upstream commit:

```text
node scripts/sync-lmfpd.mjs --latest
node scripts/sync-lmfpd.mjs --ref SHA [--upstream LOCAL_REPO]
node scripts/sync-lmfpd.mjs --latest --artifact-root DIR --result-file FILE
node scripts/sync-lmfpd.mjs --verify-only [--artifact-root DIR] [--upstream LOCAL_REPO]
node scripts/publish-lmfpd.mjs --base-sha SHA --artifact-root DIR --upstream-ref SHA --version-sha256 HASH [--output FILE]
```

- `scripts/sync-lmfpd.mjs`: `sync(options, { root = ROOT, build = buildBundle, reference = buildGoReference } = {})`
  returns `{ upstream_ref, changed }`; exported `verifyOnly(options, { root = ROOT, reference = buildGoReference } = {})`
  returns the verification report and throws on failure. CLI flags are unchanged.
  `verifyArtifacts(paths, { conformance, expectedVersion = null, allowLegacy = false, reference = null, additionalInputs = null })`
  returns `{ ok, checks, rows, info }`; without `reference` it requires strict static answers.
- `scripts/lib/lmfpd-sync-validation.mjs`: `validateDetectorBinary(bytes)`, `validateBank(bank)`,
  `validateDetector(detector, bank)`, `validateConformance(suite, bank, detector)`,
  `classifyConformance(suite, bank, detector)` returns `{ mode: 'static-current' | 'stale-inputs', cases, modelIds }`;
  `validateCaseInputs(cases)`, `validateAnalysis(analysis, item)`, `validateReferenceResults(result, cases, bank, detector)`;
  `prepareOutputs(outputs, strict, api)`, `canonicalAnalysis(actual)`, `compareSemantic(actual, expected, key)`.
- `scripts/lib/lmfpd-go-reference.mjs`: `buildGoReference({ stage, source, readSource, bankBytes, detectorBytes, bank, detector, cases, env = process.env })`
  returns `{ result: { built_at, cases: [{ name, analysis }] }, provenance }`; `validateGoModule(mod, sum)` pins the module closure.
- `scripts/lib/lmfpd-reference-cases.mjs`: `referenceCases(suite)`,
  `newModelCases(suite, bank, detector, source, readSource)`, `validateReferenceCoverage(result)`.
- `scripts/publish-lmfpd.mjs`: `validateCandidate(options)` returns `{ files, version }`;
  `publishCandidate({ artifactRoot, baseSha, upstreamRef, versionSha256, repo? })` returns
  `{ status: 'published' | 'unchanged' | 'stale', changed, deploySha }`.
- `.github/workflows/sync-lmfpd.yml`: **Sync LMFPD snapshot**, jobs `candidate` → `commit` → `deploy`.
- `.github/workflows/static.yml`: **Deploy static content to Pages** accepts
  `workflow_call.inputs.ref: string` (required full lowercase SHA), normal `main` push, or manual dispatch.
  Jobs `build` → `deploy`; build outputs `sha` and `artifact_id` from the resolved commit and Pages upload.

## 3. Contracts

**Runtime and selection.** CI uses Ubuntu and Node 24; create `/tmp/opencode` before staging/tests.
Builds use `npx --yes esbuild@0.28.2`, with no new dependency manifest. `--latest` resolves
`Ikaleio/lm-detector`'s default branch once and is exclusive with `--ref`, `--upstream`, and `--verify-only`.
Without a selector, use the current VERSION's `upstream_ref`. Local `--upstream` uses
`git show SHA:path`, never working-tree bytes. Remote raw/API fallback retains the same SHA.
Browser sources, raw `data/unified_bank.json`, `data/shared_detector.bin`, LICENSE,
`sdk/conformance/analyze.json`, the fixed Go SDK closure (including `go.mod`/`go.sum`), and optional
`data/unified_reference.jsonl` must all come from that SHA. `--conformance FILE` is a controlled
strict static-only offline override, unused by CI; it cannot fall back to stale inputs. Preserve
frozen historical answers; never regenerate expected with the candidate or shared TypeScript to accept it.

**Reference runtime.** Only `candidate` uses `actions/setup-go@v5`, pinned to `1.26.11` with
`cache: false`, job-local `LMFPD_GO_CACHE`/`LMFPD_GO_MODCACHE` under `runner.temp`, and `GOTOOLCHAIN: local`.
Locally, `GO_BIN` defaults to `go` on PATH. The gate accepts stable Go >=1.23 on amd64
(linux/darwin/windows); measured execution is Linux/amd64 Go 1.26.11, not a promise of other platforms.
Optional cache envs must remain task/job-local; otherwise caches belong to the temporary stage.
Go children use isolated HOME/TMPDIR/GOPATH, `GOENV=off`, `GOWORK=off`,
`GOFLAGS=-mod=readonly -modcacherw`, `GOTELEMETRY=off`, `CGO_ENABLED=0`, `GOTOOLCHAIN=local`, and empty
private/checksum bypasses. Only PATH/system-root and explicit proxy/certificate variables are inherited;
do not inherit GitHub/model credentials or compiler/module overrides. No global configuration or automatic toolchain download.

The audited source closure is the 12 fixed `sdk/go/` files in `GO_REFERENCE_FILES`, plus LICENSE;
never discover sources from model IDs. Require exact module `github.com/Ikaleio/lm-detector/sdk/go`,
Go directive `1.23`, and only `github.com/klauspost/compress v1.18.4` with the two pinned h1 entries
below. Module download identity/checksums, `go mod verify`, and exact module list
must pass; build uses `GOPROXY=off`, read-only module resolution, and preserves source/lockfile bytes.

```text
github.com/klauspost/compress v1.18.4 h1:RPhnKRAQ4Fh8zU2FY/6ZFDwTVTxgJ/EMydqSTzE9a2c=
github.com/klauspost/compress v1.18.4/go.mod h1:R0h/fSBs8DE4ENlcrlib3PsXS61voFxhIs2DeRhCvJ4=
```

Acquisition is bounded: default source limit 256 MiB, each SDK file 512 KiB, reference LICENSE 64 KiB;
raw HTTP timeout 15 seconds, same-SHA contents-API fallback 60 seconds, local `git show` 30 seconds.
Latest-resolution API calls each have a 60-second timeout. Go commands/build allow 120 seconds and
1 MiB output; local scoring allows 30 seconds and 32 MiB output. Wrapper input is at most 8 MiB,
with 1–128 unique cases (names <=160 characters), 1–3 outputs each and <=256 KiB UTF-8 text/output.

**Output boundary.** Without `--artifact-root`, publish locally after validation; with it, DIR is
separate from project artifacts and new or empty, containing repository-relative paths.
`--result-file` is fresh and outside DIR, including symlink aliases; success writes an object with
full-SHA `upstream_ref` and boolean `changed`, comparing all five files' bytes with the project baseline.
`--verify-only` reads the chosen artifact root and its manifest SHA, never publishes a result/file update;
an optional `--ref` must match that manifest. Normal verify-only requires the corresponding Go toolchain,
immutable sources and network module access or a prepared task-local module cache; temporary builds/cache
writes still occur. It validates artifact format/manifest/hashes before raw-data/reference execution,
then requires slim metadata and detector bytes to match the immutable raw bank/bin. Both new manifest hash fields may be absent in legacy
verification; new builds/publication require both. Exactly these five files may be auto-committed:

```text
assets/data/lmfpd/shared_detector.bin
assets/data/lmfpd/models.json
assets/data/lmfpd/VERSION.json
assets/vendor/lmfpd/lmfpd-core.js
assets/vendor/lmfpd/LICENSE
```

**Manifest and format.** VERSION contains `upstream: 'Ikaleio/lm-detector'`, lowercase full
`upstream_ref`, parseable `built_at`, positive safe integer `model_count`, `license: 'MIT'`, and lowercase
64-hex `detector_sha256`, `models_sha256`, `bundle_sha256`, `license_sha256` matching actual bytes.
Bank schema is `robust-number-fingerprint-bank`; detector schema is `shared-detector-v2`.
Preserve ordered unique model IDs, response counts, dimensions, build-time bindings and calibration
provenance. Binary decoding validates the little-endian u32 JSON-header length, zero alignment padding,
byte-plane float32 payload, finite values, and complete nonoverlapping bounded references.
Keep MIT grant/disclaimer and `Copyright (c) 2026 xqy2006`, including historical test provenance.

**Executable gate.** Candidate `window.LMFPD` exports `generateChallenges`, `parseNumbers`,
`decodeDetector`, `analyzeSharedOutputs`; preserve minimum 80 valid numbers and 3 recommended queries.
Its decoder must match the independent codec. Default rolling sync and verify-only always run the
independent Go reference, including `static-current` suites. First validate exact suite/result shape,
finite values, unique typed/bounded inputs, the 12 retained golden case names and all four decision branches.
All original expected results must share coherent base, model membership/metadata and calibration evidence.
Current answers must bind exact `data.built_at`, detector `base_sha256` and ranked model IDs/count,
and must match the independent reference; a wrong current golden never downgrades to stale mode.
Only an internally coherent suite with a strictly older parsed build time and different detector base
is `stale-inputs`: reuse its inputs only, retain old expected bytes/metadata unchanged, and never label
derived reference results as new official golden answers. Mixed/malformed/future suites, same-time
mismatches and older-time/current-base inconsistencies fail. Old model membership may differ, including removals.

For `verifyArtifacts`, `conformance` is `{ bytes, origin }`; `reference({ bank, detector, version, cases })`
returns `{ result, provenance }`, and optional `additionalInputs({ suite, bank, detector, version })`
returns additional raw cases only in reference mode. Sync/verify-only adapt their injected `reference`
to the raw builder signature above; these internal test seams are not CLI oracle bypasses.
Case input identity/order must remain unchanged, and wrapper JSON echoes its input SHA-256.
Validate reference case identity/count/order, finite full result shape and current snapshot binding;
record mode and source/toolchain/module/raw-input hashes in diagnostics, outside the five-file artifact.

The local wrapper only transports JSON and calls public `Load` with one absolute local data directory,
then `Analyze` on original strings and unmodified raw bank/bin. It contains no scorer/parser/ranking adapter,
uses no default remote sources/refresh and makes no model requests. Keep 11 deterministic local branch/boundary
cases. If the bank contains a model absent from static expected rankings, deterministically select the
first such model and its first three original samples from fixed `data/unified_reference.jsonl`.
Require its digest to equal both raw bank `reference_sha256` and detector `source_reference_sha256`;
bound the file to 64 MiB and each parsed record to 4 MiB. Do not construct per-model source paths or
rebuild sequences from histograms; this adds one new-model sample, not a sample for every model.
Agreement establishes cross-implementation consistency, not scientific identification accuracy or
protection against shared upstream algorithm defects; there is no independent OS network sandbox claim.

SDK input normalization validates 1–3 outputs with string `text` and positive safe integer
`expected_count`; non-strict mode truncates
excess numbers, and fewer than `max(80, ceil(expected_count * .55))` clears the text.
Analyze with `allowPartial: !strict` and apply only the explicit SDK canonical/default/English adapter.
Compare complete key sets, every ranking entry/order, scores, probabilities, calibration, diagnostics,
sequence, evidence and model version. Numeric tolerance is
`abs(a-b) <= 1e-9 * max(1, abs(a), abs(b))`; reject nonfinite values and extra/missing keys.
Arrays must be dense on both sides, with an own entry at every index and no extra enumerable keys;
iterate every index rather than `forEach`, which skips holes. Compare ranking order without sorting.

**Jobs, environment and permissions.** Schedule `17 3 * * *` is UTC 03:17 / Beijing 11:17;
`workflow_dispatch` is also supported on `main`. Sync concurrency is `lmfpd-sync-main`, without cancellation.

| Job | Permission / inputs | Required behavior |
| --- | --- | --- |
| `candidate` | `contents: read`; checkout credentials disabled | Run trusted tests and candidate code only here; emit `base_sha`, `upstream_ref`, boolean `changed`, `version_sha256`, immutable `artifact_id`. |
| `commit` | `contents: write`; separate clean exact-base runner | Download by artifact ID; trusted byte validator checks allowlist, regular files, sizes, VERSION digest, four hashes, metadata/header and MIT notice. Never load/eval candidate JS. |
| `deploy` | `contents: read`, `pages: write`, `id-token: write` | Explicitly call reusable Pages workflow with `commit.outputs.deploy_sha` when nonempty. |

Publisher byte limits: detector 256 MiB, models/bundle 32 MiB each, VERSION/LICENSE 64 KiB each.
Candidate step env: `ARTIFACT_ROOT`, `RESULT_FILE`; publisher step env: `BASE_SHA`, `UPSTREAM_REF`,
`VERSION_SHA256`, `ARTIFACT_ROOT`. Publisher `--output` falls back to `GITHUB_OUTPUT` and appends
`deploy_sha=...`; errors emit no deployment SHA. `LMFPD_DEBUG` enables sync stack traces;
`NODE_USE_ENV_PROXY=1` at process start opts Node fetch into configured proxy variables.
Use repository `GITHUB_TOKEN` plus Pages OIDC, no personal PAT. Repository/organization policy must
allow write permission, main rules must allow the bot's normal fast-forward push, and Pages Source
must be GitHub Actions; full automation also requires no human approval in `github-pages`.

Publisher checks HEAD/remote main against `baseSha`, rechecks during validation/before normal push,
and checks the resulting remote SHA. A race returns `stale` with empty `deploySha`; never force/rebase.
Unchanged bytes return base SHA without an empty commit for recovery deployment. Explicitly call
Pages: `GITHUB_TOKEN` pushes do not retrigger push. All actual Pages jobs share the `pages` lock,
`cancel-in-progress: false`; check main after lock acquisition and before deploy, skipping stale targets.

**Pages job boundary.** The reusable Pages workflow defaults to `contents: read`. Its `build` job
has only that permission: resolve one full SHA, checkout it without persisted credentials, stage and
upload the site, and emit `sha: steps.ref.outputs.sha` plus `artifact_id: steps.upload.outputs.artifact_id`.
The upload-pages composite exposes `artifact_id` (underscore). The dependent `deploy` job uses
`needs: build` and `if: needs.build.outputs.artifact_id != ''`, retaining GitHub's default successful
dependency requirement. Failed/skipped builds or missing upload IDs must not deploy; do not use
`always()` or continue-on-error to bypass this. Only `deploy` has Pages/OIDC write permissions,
the `github-pages` environment and the shared `pages` lock. It checks out `needs.build.outputs.sha`,
checks current main after acquiring the lock, conditionally runs Setup Pages, then checks main again
immediately before deployment. The build needs no lock or environment. Keep the sync caller's exact-SHA
input and avoid a conflicting caller lock. The upload ID is an identity/eligibility output, not an
input accepted by deploy-pages v4. Separate jobs follow the supported upload/deploy layout, but do
not guarantee internal artifact visibility; cloud acceptance must still be observed.

**Pages package.** In the `build` job, create a fresh `$RUNNER_TEMP/apitest-site` directory and copy
only `index.html`, `assets/`, `CNAME`, `.nojekyll`, and `LICENSE`, preserving relative paths and bytes.
Upload that directory with the existing Pages artifact action. Do not upload the repository root:
tests/fixtures, scripts, proxy sources, `.trellis`, `.opencode`, and other development files are excluded.
Missing required inputs or an existing staging directory must fail before upload. Setup Pages runs
later in `deploy`; staging consumes none of its outputs. Preserve action versions, the deploy
permissions/environment/lock and exact-SHA/main guards when changing packaging.
Local package validation does not establish Pages service acceptance or diagnose a backend HTTP 500.

**Browser boundary.** On fingerprint activation, fetch VERSION with `cache: 'no-store'`, validate it,
and pin the acquired snapshot for this page. Core URL uses bundle hash and SRI (legacy SHA fallback);
metadata/detector URLs use their hashes, with Web Crypto verification before parse/decode.
Cache key is `built_at:detector_sha256`; verify memory/IndexedDB hits too. Ignore a corrupt key and
attempt one fresh download, never reuse corrupt bytes; unavailable storage falls back to memory.
An acquisition failure may retry VERSION; subsequent retries retain the pinned manifest/core.
Refresh adopts a new snapshot. Preserve visible retry errors and controller/run cancellation epochs.

## 4. Validation & Error Matrix

| Condition | Required result |
| --- | --- |
| Bad selector, short SHA, unsafe/nonempty output, existing result | Nonzero exit with contextual error; do not publish a candidate/result. |
| Coherent strictly older suite with different base | Reuse inputs only; independent Go reference, coverage and full candidate comparison must pass before publication. |
| Malformed/mixed/future suite, missing required case, current binding/golden mismatch, or older time with current base | Reject; never downgrade these failures to stale-input mode. |
| Network failure, source/module/checksum/API/MIT drift, invalid float/reference/digest | Reject before publication; preserve existing five artifacts and deployed site. |
| Reference timeout/nonzero/empty/oversize/invalid JSON, changed input, missing/reordered/unbound result, or coverage failure | Reject before publication; emit no success result or deployment SHA. |
| Any candidate semantic difference, non-top mutation, sparse array or extra/missing key | Reject even with recomputed valid artifact hashes; preserve all five baseline files. |
| Candidate extra path/symlink, VERSION digest mismatch or any hash mismatch | Trusted publisher rejects; no commit/push/deployment SHA. |
| Main advances / normal push denied | Race skips deployment; permission failure exits nonzero. Actions step summary directs inspection; next run uses current main. |
| No byte changes | No empty commit; emit valid base SHA for redeployment. |
| Pages build fails/skips or emits no artifact ID | Dependent deployment remains ineligible. |
| Obsolete Pages target | Skip after lock/current-main checks. |
| Missing required website input or existing Pages staging directory | Fail staging; do not upload an incomplete or stale package. |
| Uploaded artifact is absent from deploy-pages' internal query | Report artifact discovery failure separately; later REST visibility does not prove earlier internal availability. |
| Correct artifact found but Pages creation returns HTTP 500 | Preserve run, target SHA, artifact ID and request ID; do not attribute the error to discovery or claim a local packaging test fixed it. |
| Browser bad manifest, bundle SRI or data hash/binding failure | Visible retry state, no scoring with mixed data; unrelated page features remain available. |

## 5. Good / Base / Bad Cases

- **Good:** a new full SHA passes independent Go/candidate comparisons and any current official golden;
  coherent stale inputs are allowed under the strict classification gate. Counts/data may grow or change;
  only the five validated artifacts proceed through the existing writer and exact-SHA deployment.
- **Base:** an identical pinned-SHA rebuild still passes independent validation and keeps all five bytes
  stable with `changed: false`; the publisher can redeploy the base SHA for recovery.
- **Bad:** mixed/current-wrong/future expected, reference failure, or a candidate-only non-top/sparse
  ranking mutation; reject and retain the site. A strict `--conformance` override also rejects stale answers.

## 6. Tests Required

```bash
node --test tests/sync-lmfpd*.test.mjs tests/lmfpd-publish*.test.mjs
node --test tests/lmfpd-loader.test.mjs
node scripts/sync-lmfpd.mjs --verify-only
node tests/lmfpd-loader.e2e.mjs
node tests/proxy-browser.e2e.mjs
git diff --check
```

- Keep five immutable historical artifacts in `tests/fixtures/lmfpd-sync/supported/` with matching
  `analyze-supported.json`, independent of production/Git history; assert hashes, unchanged expected, legacy/full acceptance and mutation rejection.
- Exercise consecutive updates and next-checkout preflight; distinguish synthetic timestamp-only
  orchestration tests from real changed-data evidence. Retained real SDK/browser runs cover 63 -> 77 -> 78
  models at `1e58ed83c1cde17f88cba89560ad4d083042ae92` -> `573be9074d5036ce08710ccd6ed4da45e983c707`
  -> `e305b9bee938135804541c45b03e3a5cfeac44b9`, then changed 78-model data at
  `2a26c24c2d41f67e514c7e749476b3216751484a`, plus repeated-SHA `changed: false`.
  See task `11-30-lmfpd-stale-conformance/research/evolution.md`; these fixed snapshots are not a claim
  about future latest. Frozen historical static answers must reject later snapshots; never pair them with rolling production.
- Cover immutable local reads, same-SHA network fallback, deterministic/no-change outputs, unsafe
  paths, all export/schema/license gates, rank/probability/calibration differences and failed publication.
  Complete comparisons must reject deleted non-top entries, sparse arrays on either/both sides and
  extra array keys, including when a changed bundle has a valid recomputed manifest hash.
- Cover coherent stale acceptance, malformed/mixed/future/missing-case rejection, current wrong golden
  and strict static-override rejection. Require full-field comparisons for every model, not just the winner.
  Reference tests cover timeout/nonzero/empty/oversize/invalid or altered-input results, missing/reordered
  cases, nonfinite/binding/coverage errors, exact module/checksums, bounded fixed source/raw-sample paths
  and credential-free child env. Explicit transport doubles test interfaces, not independent scoring.
  Real reference failure and candidate-only non-top score/probability/order mutations must preserve
  all five baseline hashes and emit no candidate/result; verify-only preserves production/result files.
- Publisher/workflow tests assert byte-only validation, exact allowlist/digests, no candidate execution,
  denied pushes/main races, permission isolation, explicit reuse, shared lock and stale target guards.
- Pages workflow tests assert successful build dependency, SHA/upload-ID wiring and job permissions;
  execute actual input resolution plus main advancing during build/lock wait and after setup. Parse both
  workflows and check every run block with `bash -n`; the focused entry is
  `node --test tests/lmfpd-publish-workflows.test.mjs`. Local checks do not emulate artifact service visibility.
- Execute the actual Pages staging shell with quoted paths; compare all runtime bytes and resource
  paths, verify fingerprint hashes, exclude development files, and reject missing inputs/stale output.
- Loader unit and real Chrome tests assert initial lazy loading, version/hash URLs, actual SRI/Web
  Crypto/IndexedDB verification, mixed/corrupt bytes, storage fallback, retry and fixed-page snapshot.
  Chrome defaults to `/usr/bin/google-chrome` (`APITEST_E2E_CHROME` overrides it). Cover manual scoring,
  sampling and cancellation with local mocks, without API credits or claims of an actual Actions/deploy run.

## 7. Wrong vs Correct

- **Wrong:** loosen fixture bindings, relabel malformed/current-wrong answers as stale, compare only the
  winner, or recompute expected using the candidate/shared TypeScript to accept HEAD.
  **Correct:** classify coherent older inputs strictly, run the independent same-SHA Go reference,
  preserve original expected and require current official golden plus complete dense-array semantic checks.
- **Wrong:** execute candidate JS in the write job, rely on bot push to trigger Pages, or force-push.
  **Correct:** use trusted byte validation, an exact deployment SHA, explicit Pages reuse and stale guards.
- **Wrong:** roll back only the detector or replace a core during scoring.
  **Correct:** pause sync, restore all five via a normal commit, redeploy, and refresh for a new page snapshot.
- **Wrong:** upload the entire checkout as the public website.
  **Correct:** stage only the runtime allowlist; validate the package before uploading it.
- **Wrong:** diagnose every red Pages run as the same HTTP 500, or repeatedly rerun a job that uploads
  into an existing run without checking duplicate artifacts.
  **Correct:** distinguish upload, discovery, creation and live-publication stages using exact run/SHA/ID
  evidence; use an explicitly authorized fresh run when a controlled cloud comparison is needed.
