# Local validation evidence

## Scope and method

Read-only investigation by explorer session `ses_dd354aca3ffepyHGGd4suEk1LY`, reconciled on 2026-11-30. No application changes or tests were executed during this investigation. Remote failure information below was independently retrieved by the parent with GitHub CLI.

## Confirmed failure

- `.github/workflows/sync-lmfpd.yml:3` configures cron `17 3 * * *` and manual dispatch, not push.
- The workflow is active. Four scheduled runs from 2026-11-26 through 2026-11-29 failed.
- Run `46260657938`: 58 preflight tests passed; candidate construction then failed with `Conformance built_at binding mismatch: 2026-11-17T19:37:59.839365+00:00 vs 2026-11-29T06:23:30.572768+00:00.` Commit and deploy jobs were skipped.
- Run URL: https://github.com/aiqiji7/apitest/actions/runs/46260657938
- The parent verified remote VERSION still matches the local 63-model snapshot, upstream `1e58ed83c1cde17f88cba89560ad4d083042ae92`.

## Existing contracts

- `scripts/sync-lmfpd.mjs:170`: local upstream sources are immutable Git objects; remote fallback preserves the selected SHA.
- `scripts/sync-lmfpd.mjs:200`: conformance normally comes from `sdk/conformance/analyze.json` at that SHA.
- `scripts/sync-lmfpd.mjs:289`: `verifyArtifacts` checks formats, hashes, bindings, decoder parity, exports, and complete analysis results.
- `scripts/sync-lmfpd.mjs:478`: `sync` loads bank/bin/conformance and validates conformance binding before building. Stale expected therefore blocks all current candidates.
- `scripts/sync-lmfpd.mjs:554`: verify-only also needs a coherent conformance source and must be included in the repair.
- `scripts/lib/lmfpd-sync-validation.mjs:6`: independent binary decoding validates representation and bounds, not scoring correctness.
- `scripts/lib/lmfpd-sync-validation.mjs:126`: SDK input adaptation and canonical presentation are local adapters, not an independent scoring oracle.
- `scripts/lib/lmfpd-sync-validation.mjs:163`: semantic comparison covers complete keys, arrays, order, and numbers at relative/absolute tolerance `1e-9`.
- `scripts/lib/lmfpd-sync-validation.mjs:177`: static conformance binds built_at, detector base SHA, model count and model IDs. Removing only built_at does not repair the mismatch.

## Historical rationale and test gap

The prior task `.trellis/tasks/archive/2026-11/11-25-lmfpd-auto-sync/research/upstream-contract.md:7` already found different model generations inside one upstream commit. Same Git SHA proves provenance, not that generated expected answers match the data.

`tests/sync-lmfpd.test.mjs:20` maintains immutable supported artifacts with fixed hashes. Preserve them unchanged. Tests at lines 231 onward reject altered non-top scores, probability, order and extra fields. Failure-preservation checks start near line 422.

Existing consecutive-update coverage at `tests/sync-lmfpd.test.mjs:271` and `:363` changes timestamps while retaining scoring weights and expected values. This verifies orchestration but does not establish that real model or weight updates work. New evidence must include genuinely different datasets.

## Alternatives and recommendation

- Removing bindings or rewriting old metadata conceals inconsistent generations: reject.
- Candidate bundle generating its own expected output is circular: reject.
- Another process using the same shared TypeScript scorer can detect packaging errors, but is insufficient as an independent scoring reference.
- Waiting for upstream retains safety but does not meet the requested sustained-update behavior.
- Prefer the independently implemented official Go SDK on raw same-SHA data, retaining immutable history and matching official golden answers.

This changes the validation evidence mechanism and requires an explicit spec update after approval; the current `.trellis/spec/backend/lmfpd-auto-sync.md:41`, `:139`, `:154`, and `:189` intentionally reject stale fixtures and prohibit self-generated acceptance answers. The approved design must distinguish independent differential evidence from self-validation.

## Verification boundary

Keep publisher, frontend and Pages deployment interfaces intact. Focused commands are the sync/publish tests, loader tests if production artifacts change, and real fixed-SHA isolated sync runs. A local passing result does not establish cloud publication; remote deployment remains separately authorized and observable.
