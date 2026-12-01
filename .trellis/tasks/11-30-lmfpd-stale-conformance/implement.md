# Implementation and verification plan

## Gate 0: planning review

- [x] Create task and record confirmed failure.
- [x] Inspect local validators, immutable fixtures, publication boundaries and past decisions.
- [x] Inspect upstream independent implementations and public APIs; record evidence in research/.
- [x] Write PRD, design and implementation plan; curate implementation/check context.
- [x] User approves reviewed design, candidate-only Go/runtime dependency scope, and local isolated verification.
- [x] Run `task.py start` only after that approval; load trellis-before-dev and relevant specs.

## Work graph and ownership

1. Feasibility lane (bounded fixer): independently run audited official Go API and current browser candidate on fixed raw data in task-local staging. No application implementation until the evidence proves current tolerance works. Inspect available local tooling first; never silently install global tools or alter user configuration. If dependencies/tools require scope beyond approved local setup, report the precise blocker.
2. After feasibility, implementation lane (fixer, owns sync script, validation helpers, new reference wrapper and focused tests): introduce strict suite classification, immutable source staging, independent result generation/comparison and verify-only integration. Start with regression tests that fail under the old behavior.
3. Workflow lane after integration contract is fixed (same specialist or separate non-overlapping fixer; owns candidate setup and workflow tests): add only the necessary Go setup to the candidate job, retaining existing permissions and trigger/deployment contracts.
4. Verification lane (trellis-check): independently assess focused tests and real snapshot evidence. Use oracle escalation only if numerical divergence, source trust or binding decisions remain genuinely uncertain.
5. Documentation/spec updates after verified behavior, then final local status/diff review. No git commit/push or cloud dispatch without separate authorization.

## Gate 1: real feasibility evidence

- [x] Verify exact Go availability/version and supported toolchain; confirm upstream module checksums and local-source Load path.
- [x] Pin `e305b9bee938135804541c45b03e3a5cfeac44b9` first; compare complete independent results and browser results for all upstream inputs at existing `1e-9` tolerance.
- [x] Compare branch/boundary cases and at least one new-model input. Preserve all mismatch details, not just top-1 output.
- [x] Verify supported historical golden data unchanged; if that SHA lacks the Go API, use existing strict golden verification and clearly document the boundary.
- [x] Parity passed at the original tolerance; no binding relabel, expected rewrite or weakened check was needed.

## Gate 2: regression and implementation

- [x] Failing tests: coherent stale suite plus current valid data can pass only with an independent successful reference; matching-but-wrong golden, malformed/mixed suite and candidate-only score mutations fail.
- [x] Add explicit reference source/case/result validation, bounded execution and module identity/checksum checks.
- [x] Keep all raw-data, format, provenance, license and manifest gates, exact five-file output boundary and result semantics.
- [x] Cover reference timeout/nonzero exit/empty output/missing cases/nonfinite numbers and altered inputs; ensure no circular candidate-generated expected values.
- [x] Add durable local branch/boundary cases and realistic consecutive snapshot transitions.
- [x] Verify source fallback remains at one SHA; local --upstream reads immutable objects, not checkout contents. Tests cover fallback semantics; live HTTP availability remains an explicit external limit.
- [x] Keep strict controlled conformance override behavior, and update verify-only without production writes.

## Gate 3: narrow runnable checks

Execute from the repository root after implementation:

```bash
node --test tests/sync-lmfpd*.test.mjs tests/lmfpd-publish*.test.mjs
git diff --check
```

Use fresh isolated output paths under verified `/tmp/opencode/`; replace each unique directory suffix at execution time, never reuse a nonempty candidate directory:

```bash
node scripts/sync-lmfpd.mjs --ref e305b9bee938135804541c45b03e3a5cfeac44b9 --artifact-root /tmp/opencode/lmfpd-e305-UNIQUE --result-file /tmp/opencode/lmfpd-e305-UNIQUE-result.json
node scripts/sync-lmfpd.mjs --verify-only --artifact-root /tmp/opencode/lmfpd-e305-UNIQUE
node scripts/sync-lmfpd.mjs --latest --artifact-root /tmp/opencode/lmfpd-latest-UNIQUE --result-file /tmp/opencode/lmfpd-latest-UNIQUE-result.json
```

These commands must use approved task-local tooling and the actual implemented interface. Replace explanatory UNIQUE tokens before running; do not copy them into production configuration. Record selected SHA, dataset model count, data hashes, SDK/source identity, Go version, full-field result, timing and failure-preservation evidence.

Executed evidence: `research/implementation.md`, `research/evolution.md` and `research/check.md`. Final maintenance suite: 70 passed. Normal immutable local `--ref --upstream` sync and verify-only passed on all real snapshots. The moving latest selector was resolved once through official gh API and cross-checked with Git, then fixed to the selected SHA; live HTTP fallback availability was not claimed.

## Gate 4: real evolution and failure preservation

- [x] Validate frozen `1e58ed83c1cde17f88cba89560ad4d083042ae92`, intermediate `573be9074d5036ce08710ccd6ed4da45e983c707`, and `e305...` as genuinely different snapshots. Intermediate dataset and SDK were built and verified.
- [x] Exercise S0 -> S1 -> S2 in an isolated test root; next-round maintenance preflight passes, historical golden hashes unchanged. Repeated same-SHA sync produces changed=false.
- [x] For corrupt data, altered candidate non-top score/probability/order, and reference failure, compare all five production/test-baseline byte hashes before/after; no candidate or success result was published.
- [x] Re-run publisher/workflow tests to establish allowlist, independent writer, normal-push race handling and explicit precise-SHA Pages reuse.
- [x] After these gates, refresh the five local production paths coherently to selected SHA `2a26c24c2d41f67e514c7e749476b3216751484a`; LICENSE remained byte-identical. No remote publication.
- [x] Run loader checks and actual browser behavior with the 78-model dataset: 55 unit tests and 12 Chrome checks passed. No visual redesign or model API calls.

```bash
node --test tests/lmfpd-loader.test.mjs
node tests/lmfpd-loader.e2e.mjs
```

Do not run unrelated proxy checks by habit. Expand scope only if changed behavior or failures require them.

## Gate 5: report and approval boundaries

- [x] Independent check read source/config and VERSION, and the parent read updated specs/README back; final status/diff review found only this task's changes.
- [x] Record measured local behavior and external limits in research/feasibility.md, implementation.md, evolution.md, check.md, docs.md and completion.md.
- [x] Keep changes uncommitted through local acceptance; the user subsequently authorized the local work commit. Push remains outside authorization and no Actions/live Pages success is claimed.
- [x] Leave reviewed code, workflow, documentation and snapshot ready for separately authorized publication; do not execute remote writes implicitly.

## Rollback points

- Before application edits: only task planning artifacts exist.
- Before production refresh: production five-file snapshot stays unchanged; isolate feasibility and real candidate experiments.
- After local refresh: restore all five coherently through an ordinary reviewed patch/change if needed; do not use destructive Git commands.
- Source/workflow rollback removes the reference integration and candidate Go setup together, retaining last valid data; no global dependency cleanup is needed because none is installed.
