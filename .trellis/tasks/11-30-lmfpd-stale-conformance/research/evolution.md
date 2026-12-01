# Real snapshot evolution and approved local refresh

## Outcome and scope

PASS. The actual sync/reference implementation validated real S0 -> S1 -> S2 updates and a separately resolved newer main snapshot, preserving the original complete-result tolerance `abs(a-b) <= 1e-9 * max(1, abs(a), abs(b))`. The local five-file production set was then refreshed coherently through normal sync publication. Loader unit tests, real Chrome acceptance and the next full maintenance preflight passed after refresh.

This lane changed only the five authorized production paths (LICENSE stayed byte-identical) and this research record. It did not edit scripts, tests, workflows, specs, README, task status or frozen fixtures. Existing implementation/workflow changes belong to other lanes. No project commit, push, remote workflow, deployment or global environment change was performed. Changes remain uncommitted because those operations are expressly outside authorization.

Applied skill: `.opencode/skills/trellis-before-dev/SKILL.md`; read implement.jsonl entries first, then PRD/design/implementation plan, implementation handoff and relevant backend/shared guidelines. No general external research/search was performed. Direct official GitHub API and Git transport acquired the required immutable artifacts; other conclusions use local source and measured execution.

## Retained evidence and provenance

- Experiment root: `/tmp/opencode/lmfpd-evolution-vNw6I7`.
- Reusable experiment driver: `/tmp/opencode/lmfpd-evolution-20261130.mjs`.
- Go/toolchain/cache root retained: `/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K`.
- Browser report: `/tmp/opencode/lmfpd-loader-e2e-QK01y2/report.json`; visible SRI failure screenshot: `sri-failure.png` in that directory.
- Final machine-readable evidence: `final-evidence.json`, `production-evidence.json`, `failure-evidence.json`, `historical-evidence.json`, per-step `s*-evidence.json`, full independently computed `s*-reference.json`, per-SHA acquisition manifests and Git tree listings under the experiment root.

Before creating staging, `/tmp/opencode` and the retained parent were verified as real directories. All 24 retained official source/data files were rehashed against Gate 1 acquisition.json, including raw reference, bank/bin, browser source, Go SDK and original conformance. The three retained historical interface files at both old SHAs were also rehashed. All matched. The Go archive again matched `9849f4e04ee35303714e34fbc3ac8ab44ea3e448a95aa182f91e3b9b79c710ec`; the executable reported `go version go1.26.11 linux/amd64`.

Used only explicit `GO_BIN`, `LMFPD_GO_CACHE`, `LMFPD_GO_MODCACHE` from that task-local root. Actual reference builds verified the exact official `github.com/Ikaleio/lm-detector/sdk/go` module plus `github.com/klauspost/compress v1.18.4`; `go mod verify` returned `all modules verified` each time. The wrapper hash stayed `604029f28eb4d84e44c30d5a7eac10926d4082cf322571db765f3a8a082a44b4`. No fake oracle or candidate-derived expected answer was used for real snapshot runs.

## Latest resolution and immutable acquisition boundary

Resolved main once using authenticated official `gh api repos/Ikaleio/lm-detector/commits/main`, recording its complete SHA, message and commit timestamp. An independent `git ls-remote https://github.com/Ikaleio/lm-detector.git HEAD` returned the same SHA:

```text
selected latest: 2a26c24c2d41f67e514c7e749476b3216751484a
commit time:     2026-11-30T15:03:22Z
message:         fix(data): refresh Claude 5 fingerprints from Anthropic
recorded at:     2026-11-30T15:56:59.621Z
```

The API/ls-remote calls preceded the recorded-at timestamp; this timestamp is evidence persistence time, not a claimed exact HTTP response time. No second moving-main resolution was used. This latest SHA is newer than e305 and has genuinely changed raw data, despite retaining 78 models.

To avoid the HTTP contents/raw rate limit already measured in the implementation handoff, created a task-local bare partial Git mirror at `upstream.git` and fetched the four real official commits using `git fetch --depth=1 --filter=blob:none origin FULL_SHA`. These are actual official commit objects, not locally fabricated commits or SHA aliases. All file reads used `git show FULL_SHA:path`. For each of 24 required files per snapshot, the acquisition manifest records official immutable source URL, bytes, SHA-256 and Git blob ID; recomputed `sha1("blob " + length + NUL + bytes)` matched the selected commit tree. e305's entire required closure additionally matched Gate 1's independent retained acquisition hashes.

Difference from network default: selectors were explicit `--ref FULL_SHA --upstream MIRROR`; latest was resolved via gh first rather than the unauthenticated built-in `--latest` resolver. Data, algorithms, SDK, LICENSE, original suite and raw sample reference still came from one actual selected SHA. After Git acquisition, validation used local immutable objects and task-local caches; this is not evidence that unauthenticated HTTP acquisition is currently reliable. No new rate-limit failure or blind retry occurred in this lane.

## Genuine dataset transitions

| Stage | Full upstream SHA | Data built_at | Models | Raw bank SHA-256 | Raw detector SHA-256 |
| --- | --- | --- | ---: | --- | --- |
| S0 | `1e58ed83c1cde17f88cba89560ad4d083042ae92` | `2026-10-25T10:04:10.682171+00:00` | 63 | `167edd84bd310bf30775245672944e3201e5ae6b77c5aab40a516494f7cd39fd` | `6a102f86c3f8a9aeeb052edfbdf5edf6f9e891ac6693129a4e007139c74861f6` |
| S1 | `573be9074d5036ce08710ccd6ed4da45e983c707` | `2026-11-25T04:42:35.713Z` | 77 | `b3bb14374d25521ebba90b84246d474d215ee6c22dd9d4e8e73353603a4c3c5e` | `72002fd126b9be41bfab515199c07f416e66a18a9e1b529383864d42f4f8453c` |
| S2 | `e305b9bee938135804541c45b03e3a5cfeac44b9` | `2026-11-29T06:23:30.572768+00:00` | 78 | `9535c6205893ac996371b83b6586762cb7a4ddcf1e76a100d54bec3640ff0a82` | `56186cb57b994d1a7d3a5f6413c8934498b5c98fe701d9f46a4ff4e92668f16c` |
| Latest | `2a26c24c2d41f67e514c7e749476b3216751484a` | `2026-11-30T14:52:29.340261+00:00` | 78 | `a40521c36029db290081c4b8fe1767436caf6d2ece838af2b653ccdc064b562c` | `81beaaf57268fdda7e099c82f5354f7595aca2d082973361aa0972b45792871b` |

Before relying on S1, verified its actual 77-model set, distinct detector base, official SDK source closure and unchanged reviewed module/checksums. Independently hashed raw bank `robust`, detector `ranker` and binary payload excluding metadata: each changes across every adjacent pair, including e305 -> latest. These are real weights/data updates, not synthetic timestamp changes. Per-component digests and detector/model identity are in `final-evidence.json`. SDK implementations at S0/S1 were actually built and executed, rather than inferred from interface presence. Latest SDK request-related files differ from e305 (Gemini transport support); the audited public local Load/Analyze path remains compatible and passed actual execution.

## Execution results

An isolated `evolving-root` initially copied the five old production artifacts. Each step invoked the actual exported `sync` with its normal builder and actual `buildGoReference`, using only the supported `root` isolation argument. A transparent wrapper saved the real reference result/provenance unchanged. After every sync, actual `verifyOnly` ran on the resulting baseline. The production five-file hashes were checked unchanged throughout these steps.

| Step completion (UTC) | Step | Mode | Full analyses | Total checks | changed | Sync + verify ms |
| --- | --- | --- | ---: | ---: | --- | ---: |
| `2026-11-30T15:59:51.952Z` | S0 rebuild | static-current | 23 | 37 | false | 7099 |
| `2026-11-30T16:00:09.642Z` | S0 -> S1 | stale-inputs | 25 | 39 | true | 8192 |
| `2026-11-30T16:00:38.699Z` | S1 -> S2 | stale-inputs | 25 | 39 | true | 8215 |
| `2026-11-30T16:00:46.925Z` | repeat S2 | stale-inputs | 25 | 39 | false | 8131 |
| `2026-11-30T16:04:00.524Z` | S2 -> latest | stale-inputs | 25 | 39 | true | 8167 |
| `2026-11-30T16:04:08.846Z` | repeat latest | stale-inputs | 25 | 39 | false | 8226 |

Every full analysis comparison checked all keys/nulls, every ranked entry/order, scores, probabilities, calibration, diagnostics, evidence, sequence and model version at the original tolerance. S0 additionally matched all 12 original same-snapshot official golden answers; S1/S2/latest reused original stale suite inputs, never rewrote old expected metadata, and compared against actual independent Go results. Local branch/boundary and new-model cases passed. The new-model case uses original same-SHA `gemini-4-neon` raw record `cd47941e-14c3-4f73-9119-204c84e7930a`, first three original samples; latest reference digest is `e366fe777c313347bb6ee0392b091952dc322a9235da5c4d8fa49c6cee989f50`.

Normal CLI independently generated `latest-candidate` (39/39, changed=true), then normal verify-only passed read-only. Its five hashes exactly matched the independently evolved latest baseline. After production refresh, another normal CLI candidate rebuild against current production returned `changed=false` and reproduced all five bytes. The full 70-test sync/publish/workflow maintenance preflight passed both before and after production refresh; the post-refresh log explicitly reports 70 passed, 0 failed. Existing synthetic evolution tests remain separately identified as synthetic.

Strict static `verifyArtifacts` on the frozen historical supported artifacts still passed all 12 original answers. All five historical files and the original suite remained byte-identical; suite SHA-256 remains `7bdd3ab697de6b1a2600d7dc19103380c10139abfd6f0db8e92a03141ad0ce73`.

## Failure preservation

Before publication, ran actual sync on latest with candidate-only non-top score, probability and ranking-order mutations. The test-only build callback appended one explicit mutation to the previously validated real latest bundle; the manifest digest was computed normally by sync. Every variant ran the real official Go reference and failed complete-result validation. Each preserved all five isolated baseline and production hashes and emitted neither candidate VERSION nor success result.

Actual reference spawn failure was induced by a nonexistent task-local GO_BIN (no fake result callback). It failed closed before publication, preserving both five-file baselines and emitting no candidate/result. A separately copied candidate detector had one payload byte flipped; actual verify-only rejected its manifest hash mismatch. Original latest candidate hashes remained unchanged. Full failures and retained stages are in `failure-evidence.json` and `failures-console.log`.

## Local publication and final five-file identity

After the above gates and 70-test preflight, the driver checked selectedSHA, all five candidate hashes, equality with the separately evolved baseline, failure evidence and original production hashes. It then invoked actual normal sync local publication with explicit latest SHA and immutable mirror, without a custom builder/reference. All 39 checks passed; publication changed=true. A subsequent production verify-only passed 39/39 and preserved bytes. LICENSE was included in coherent publication but remains unchanged.

Final VERSION: upstream `Ikaleio/lm-detector`; ref `2a26c24c2d41f67e514c7e749476b3216751484a`; built_at `2026-11-30T14:52:29.340261+00:00`; model_count `78`; license `MIT`.

| Production file | Final SHA-256 |
| --- | --- |
| `assets/data/lmfpd/shared_detector.bin` | `81beaaf57268fdda7e099c82f5354f7595aca2d082973361aa0972b45792871b` |
| `assets/data/lmfpd/models.json` | `9a254bfc03cf9c3b6ad6e66e2b128d5010afd64140b4e29cd94030a82f49f346` |
| `assets/data/lmfpd/VERSION.json` | `f7be9b607eef9de287b52394a18970f4185777cb263c4ad391b8350cd2144996` |
| `assets/vendor/lmfpd/lmfpd-core.js` | `0711374abbcca83c9c5353d792586a349ae3575927a0af53273beceed23019aa` |
| `assets/vendor/lmfpd/LICENSE` | `238afb57e498990742f84b9ce6167b4e256ac06104a9938ce953bc41c14bea51` |

## Loader and native browser acceptance

- `node --test tests/lmfpd-loader.test.mjs`: 55 passed, 0 failed. Read the definition: final test reads the actual committed-path core, VERSION, models and detector and scores through the real core; it does not substitute frozen 63-model artifacts.
- `APITEST_E2E_CHROME=/usr/bin/google-chrome node tests/lmfpd-loader.e2e.mjs`: 12 passed, 0 failed, Chrome `149.0.7827.53`. The report's `observations.fixtures.current` binds actual latest SHA, 78 models and all current hashes. Manual real scoring predicted `claude-haiku-4.5` with status `评分完成`.
- Verified lazy acquisition, actual native SRI/Web Crypto/IndexedDB, corrupt bytes/cache rejection and recovery, pinned page snapshot, cancellation and source preservation. 14 VERSION, 14 core and 13 detector requests; 0 model requests, 0 runtime exceptions, only the 2 expected negative-case browser errors. No API credits used.
- Existing E2E check label says “real 63-model scoring”; this is stale descriptive text only. Code reads current production artifacts and asserts prediction membership dynamically, and the report proves the actual 78-model dataset. No test or frozen fixture adaptation was needed or made.
- E2E second-bundle change remains an explicitly local fixture using the same dataset, not a second upstream release. Real upstream evolution is established by the isolated Git snapshots above.
- `git diff --check` passed. Final hashes were reread and matched verified candidate/production evidence. Git status showed the four expected changed production files, unchanged LICENSE, this new evidence record and pre-existing other-lane changes; no commit was made.

## Reproduction commands and limits

Read-only verification using the retained actual official Git objects:

```bash
export GO_BIN=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/go/bin/go
export LMFPD_GO_CACHE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/gocache
export LMFPD_GO_MODCACHE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/gomodcache
node scripts/sync-lmfpd.mjs --verify-only \
  --upstream /tmp/opencode/lmfpd-evolution-vNw6I7/upstream.git
node /tmp/opencode/lmfpd-evolution-20261130.mjs finalize
node --test tests/sync-lmfpd*.test.mjs tests/lmfpd-publish*.test.mjs
node --test tests/lmfpd-loader.test.mjs
APITEST_E2E_CHROME=/usr/bin/google-chrome node tests/lmfpd-loader.e2e.mjs
```

Fresh isolated normal candidate rerun (choose unused output/result paths before running):

```bash
node scripts/sync-lmfpd.mjs \
  --ref 2a26c24c2d41f67e514c7e749476b3216751484a \
  --upstream /tmp/opencode/lmfpd-evolution-vNw6I7/upstream.git \
  --artifact-root /tmp/opencode/lmfpd-evolution-rerun-20261201 \
  --result-file /tmp/opencode/lmfpd-evolution-rerun-20261201-result.json
```

Original evolution commands were `node /tmp/opencode/lmfpd-evolution-20261130.mjs step 0`, then `step 1`, `step 2`, `step 2 repeat`, `step 3`, `step 3 repeat`; completed output paths intentionally reject reuse. For a new full reproduction, use a new experiment directory and retain originals rather than rerunning publication modes blindly. `finalize` rechecks current production, frozen assets, repeat hashes and recorded test/browser evidence; it does not rerun those tests itself.

Evidence strength is high for measured complete-result consistency, real data evolution, byte preservation and actual local browser loading. This does not prove scientific identification accuracy, absence of shared upstream design flaws, HTTP fallback availability, future moving main contents, Actions service success or live Pages publication. Official local Load/Analyze source was used with no model request; no independent network-syscall sandbox is claimed. Timestamps above are actual UTC tool evidence (the environment's local date label may differ). Local refresh is complete; remote publication remains unperformed.
