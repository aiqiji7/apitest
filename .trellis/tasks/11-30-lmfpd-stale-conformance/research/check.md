# Independent check and minimal repair

## Decision and scope

PASS for the application/workflow implementation after one reproduced integrity-check defect was fixed. README/spec updates remain assigned to the parent and are still required before declaring the whole task complete. No unresolved implementation blocker was found in this review.

This check used the injected task context, then read check.jsonl, the task PRD/design/implementation plan, implementation/evolution handoffs, relevant local specs and retained machine-readable evidence. Applied skills: trellis-check and trellis-before-dev. The approved differential-validation design takes precedence over the old spec's blanket rejection of stale suites; that intentional change is not reported as a defect.

All findings use local source, immutable Git objects and retained execution evidence. No external web search or new upstream investigation was performed. No project commit, push, remote workflow dispatch, deployment, global installation, production-asset edit, frozen-fixture edit or delegation was performed by this check. Tests exercise commits/pushes only in their existing disposable local fixture repositories. Changes remain uncommitted because publication is outside authorization.

## Files checked

- scripts/sync-lmfpd.mjs
- scripts/lib/lmfpd-sync-validation.mjs
- scripts/lib/lmfpd-go-reference.mjs
- scripts/lib/lmfpd-reference-cases.mjs
- scripts/lmfpd-reference/main.go
- tests/sync-lmfpd.test.mjs
- tests/sync-lmfpd-reference.test.mjs
- .github/workflows/sync-lmfpd.yml
- tests/lmfpd-publish-workflows.test.mjs
- The five production paths: VERSION.json, models.json, shared_detector.bin, lmfpd-core.js and LICENSE (LICENSE has no diff).

Also inspected the unchanged publication boundary, immutable-fixture test assertions, retained evolution/production evidence and Chrome report. Git status/diff/stat were inspected before editing and again after verification.

## Issues, ordered by severity

### P1 — fixed: sparse candidate arrays bypassed complete result comparison

The existing compareSemantic array branch used actual.forEach. JavaScript skips deleted array entries, so a candidate that returned the correct array length but deleted a non-top ranked result could pass the full-result gate. This affected the required every-ranking-entry guarantee even with a valid recomputed bundle digest.

Reproduction was added first to the existing candidate mutation regression: delete a.results[1]. The test failed because verifyArtifacts returned ok=true. It used the explicitly labeled transport double already present in this test; the finding concerns the comparison boundary and does not depend on that double proving scorer independence.

Minimal fix in scripts/lib/lmfpd-sync-validation.mjs: require dense array keys, check an own entry at every index on both sides, and compare each entry using the unchanged recursive comparator and 1e-9 tolerance. This also rejects extra enumerable array keys. No scorer, canonical adapter, source provenance, publication flow or numerical threshold changed.

Regression additions:

- tests/sync-lmfpd-reference.test.mjs: candidate-only deleted non-top ranking entry is rejected after recomputing bundle integrity metadata.
- tests/sync-lmfpd.test.mjs: deleted ranking entry, extra array key, and sparse arrays on both sides are rejected.

The targeted regressions passed after the repair, followed by the complete 70-test maintenance suite and a new actual production verify-only run.

### P2 — parent follow-up: README/spec synchronization remains outstanding

README.md and .trellis/spec/backend/lmfpd-auto-sync.md still describe the old static-only rolling acceptance behavior and omit the new Go/runtime contract. Update them to cover strict coherent-stale classification, independent differential evidence, mandatory matching current golden checks, candidate-only Go 1.26.11 setup, task/job-local caches, same-SHA SDK/raw-reference acquisition, bounds and verify-only runtime/network needs. Keep the offline --conformance override explicitly strict and distinguish cross-implementation consistency from scientific correctness.

Per dispatch ownership, neither file was edited by this check. The implementation decision is approved; the outstanding documentation is not a request for a different design.

## Boundary review

- Suite classification checks exact structural keys, unique typed bounded cases, the retained historical case-name floor, result schema/finiteness, coherent old base/model/metadata/calibration evidence and all four decision branches. Same-time mismatches, future times, mixed bindings and missing cases fail. A matching current suite is compared with independently produced results before candidate execution; it cannot fall back after a wrong expected answer.
- Controlled --conformance remains strict static verification. Frozen original artifacts/answers are still independent of rolling production and their original hashes are asserted by the passing maintenance tests. Synthetic timestamp tests are explicitly labeled and do not substitute for the retained real snapshot runs.
- The Go wrapper passes original input strings and unmodified raw bank/bin through public local Load/Analyze. It contains no scoring, parsing, ranking, canonicalization or candidate-derived expected answers. Default CLI paths do not expose an oracle bypass; mock providers are explicit internal transport tests.
- The fixed source closure and LICENSE are read at one full SHA through immutable git show or same-SHA HTTP fallback. The reviewed go.mod/go.sum identity/checksum closure is exact. Toolchain auto-fetching and user Go configuration are disabled; the child environment excludes GitHub/model credentials and module/compiler bypass variables. Builds and scoring have process time/output limits; raw/source inputs have byte limits.
- The dynamic new-model case reads the same fixed data/unified_reference.jsonl path, verifies its SHA against raw bank and detector, and uses original first-three sample strings. No per-model reference path or histogram reconstruction is introduced. Every current model is present in each scored/partial full ranking. The explicit additional raw-sample requirement covers one deterministically selected model absent from static answers; it does not claim a raw-input case for every model.
- Manifest/hash/schema/binding gates precede candidate bundle execution in verify-only. Its immutable raw bank is compared with slim metadata and raw detector bytes with the manifest before reference execution. No production/result publication occurs in verify-only. Errors propagate rather than returning successful publication metadata.
- Workflow diff is limited to candidate job-local Go/cache configuration and pinned setup-go. Writer/Pages jobs do not gain SDK preparation or execution. Existing scheduling, permission isolation, clean exact-base writer, byte-only validator, five-file allowlist, normal-push race guards and explicit exact-SHA Pages reuse remain intact and passed focused workflow/publication tests.
- Current production diffs are coherent with normal upstream rebuilding: 63 to 78 model metadata, updated raw detector, banner/source sequence-gate changes in the bundle, matching manifest and unchanged MIT LICENSE. No browser controller/page redesign is included.

## Verification actually executed

Before the repair:

1. node --test tests/sync-lmfpd*.test.mjs tests/lmfpd-publish*.test.mjs — 70 passed, 0 failed, 0 skipped; approximately 29.6 seconds. This alone did not catch the sparse-array defect.
2. Actual normal production --verify-only with the retained Go toolchain/cache and immutable official mirror — 39/39 checks, 25 complete analyses, 78 ranked entries in scored/partial cases.
3. New candidate-only sparse-ranking regression — failed as expected before the fix, with delete a.results[1] incorrectly producing ok=true.

After the repair:

```bash
node --test --test-name-pattern='candidate-only non-top|semantic comparison covers' tests/sync-lmfpd-reference.test.mjs tests/sync-lmfpd.test.mjs
node --test --test-reporter=dot tests/sync-lmfpd*.test.mjs tests/lmfpd-publish*.test.mjs
node --check scripts/sync-lmfpd.mjs
node --check scripts/lib/lmfpd-sync-validation.mjs
node --check scripts/lib/lmfpd-go-reference.mjs
node --check scripts/lib/lmfpd-reference-cases.mjs
node --check tests/sync-lmfpd.test.mjs
node --check tests/sync-lmfpd-reference.test.mjs
node --check tests/lmfpd-publish-workflows.test.mjs
git diff --check
```

All exited zero. Targeted tests: 2 passed. Complete maintenance tests: 70 passed. Workflow tests parse both YAML files, check every shell run block with bash -n, and exercise actual packaging/ref/stale-guard behavior. No separate project lint/typecheck command or dependency manifest is configured for these MJS files; syntax checks and runtime tests are the applicable checks, not a claimed standalone lint/typecheck pass.

Actual production reference verification was rerun after the comparator change:

```bash
GO_BIN=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/go/bin/go \
LMFPD_GO_CACHE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/gocache \
LMFPD_GO_MODCACHE=/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/gomodcache \
node scripts/sync-lmfpd.mjs --verify-only \
  --upstream /tmp/opencode/lmfpd-evolution-vNw6I7/upstream.git
/tmp/opencode/lmfpd-gate1-e305-4AT9qY8K/go/bin/gofmt -d scripts/lmfpd-reference/main.go
```

Result: 39/39 checks passed, including all 25 complete analysis objects. Go reported go1.26.11 linux/amd64; go mod verify returned all modules verified; closure remained the official module plus github.com/klauspost/compress v1.18.4. The wrapper SHA remained 604029f28eb4d84e44c30d5a7eac10926d4082cf322571db765f3a8a082a44b4. gofmt emitted no diff. This is a real official-SDK run, not a transport-double test.

## Production and retained browser evidence

Actual current production ref is 2a26c24c2d41f67e514c7e749476b3216751484a, built_at 2026-11-30T14:52:29.340261+00:00, 78 models. This review did not resolve moving upstream main again and does not call this the latest SHA as of the review date.

After verification, independently ran sha256sum on the five production files and frozen suite. All match retained evolution evidence:

| File | SHA-256 |
| --- | --- |
| shared_detector.bin | 81beaaf57268fdda7e099c82f5354f7595aca2d082973361aa0972b45792871b |
| models.json | 9a254bfc03cf9c3b6ad6e66e2b128d5010afd64140b4e29cd94030a82f49f346 |
| VERSION.json | f7be9b607eef9de287b52394a18970f4185777cb263c4ad391b8350cd2144996 |
| lmfpd-core.js | 0711374abbcca83c9c5353d792586a349ae3575927a0af53273beceed23019aa |
| LICENSE | 238afb57e498990742f84b9ce6167b4e256ac06104a9938ce953bc41c14bea51 |
| analyze-supported.json | 7bdd3ab697de6b1a2600d7dc19103380c10139abfd6f0db8e92a03141ad0ce73 |

Reviewed /tmp/opencode/lmfpd-evolution-vNw6I7/final-evidence.json and production-evidence.json: they retain actual S0/S1/S2 plus later changed-data transitions, repeat changed=false, distinct raw/weight/payload digests, original static-current S0 checks, and failure preservation. These completed experiments were not replayed or rewritten.

Reviewed /tmp/opencode/lmfpd-loader-e2e-QK01y2/report.json: all 12 browser checks passed, fixtures.current binds the exact current 78-model SHA and hashes above, manual scoring completed with claude-haiku-4.5, and actual resource requests/digests agree. The report's old “63-model” display label is descriptive drift already disclosed in evolution.md; the data/report prove 78 models. The separately recorded loader suite has 55 passing tests. As requested, loader/Chrome suites were not rerun because the report matched current artifacts and this check changed only maintenance validation/tests.

## Remaining limits and handoff

Evidence strength is high for the reproduced/fixed comparison defect, passing local maintenance boundary, current complete-result Go/browser parity, production integrity and retained local browser behavior. No unresolved numerical mismatch or source/API uncertainty required escalation. No claim is made about scientific model-identification accuracy or resistance to coordinated upstream defects.

This review did not repeat already completed real-evolution experiments, test unauthenticated live HTTP availability, execute Actions or establish Pages service/live-site success. There is no independent OS network sandbox claim. Parent still owns README/spec updates and task artifact completion. Current application edits from this check are only the comparator and two test files; this research/check.md is the only added evidence document. Production and historical fixture bytes remain unchanged by this check.
