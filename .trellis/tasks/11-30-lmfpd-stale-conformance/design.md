# Design: independent validation for rolling LMFPD snapshots

## Status and decision

Approved for implementation on 2026-11-30, including candidate-only Go tooling and official SDK dependencies, isolated real-snapshot tests and coherent local snapshot refresh. The user subsequently authorized the local work commit; push, remote dispatch and deployment remain excluded. This design adds an independently implemented official Go reference to validate current snapshots when upstream generated expected answers lag.

The goal is sustained acceptance of valid data updates while preserving meaningful failure detection. It does not guarantee model-identification accuracy, nor eliminate common defects in upstream algorithm ports.

## Boundaries

- Keep the scheduled/manual triggers and candidate -> trusted commit -> exact-SHA Pages pipeline.
- Keep exactly five publication files and the existing manifest schema. Do not change publisher behavior or browser APIs.
- Keep strict bank/bin, provenance, binary format, MIT, hash and decoder checks.
- Keep immutable historical artifacts and their original expected answers unchanged.
- Reference execution occurs only during maintenance validation or the read-only candidate job; no browser runtime addition.
- New Go toolchain and checksummed upstream Go module dependency are explicit implementation costs. Use job/task-local environments, never global installation or user-environment changes.

## Data flow

1. Resolve latest once, or accept a full explicit SHA. Read all required browser sources, raw bank/bin, LICENSE, suite and Go SDK files from that immutable SHA. Keep same-SHA fallback and immutable local Git reads.
2. Independently validate raw data and original suite shape before executing either implementation. Validate unique case names, strict booleans, 1-3 typed outputs, safe positive expected_count, expected schema and finite values.
3. Determine whether static answers match the current snapshot. Matching requires build time, detector base, and full ordered model identity compatibility where applicable. A structurally coherent older suite may supply inputs only. Invalid JSON, malformed inputs, mixed binding evidence, missing cases, future/inconsistent metadata or a matching-but-wrong expected result must fail rather than trigger fallback.
4. Stage a bounded set of official Go package sources and exact go.mod/go.sum plus a locally maintained thin JSON wrapper. Validate module identity, require read-only module resolution and checksum verification, disable automatic toolchain fetching, and apply execution time/output limits. Unexpected dependencies or unsupported source/API changes fail with context.
5. The wrapper loads only the unmodified local raw bank/bin using the public Load API and calls Analyze on each input. No candidate-produced decoded data, scores, expected answers or JavaScript enter the reference path. No remote model requests, default data URLs, caches or refreshes.
6. Build the browser candidate normally. Compare complete candidate results against the independent reference using existing `compareSemantic` tolerance and exact key/array order requirements. For matching official answers, require reference and candidate to agree with those answers as well.
7. Only after every check passes, publish the same five candidate artifacts. Emit verification mode and provenance in logs/step summary or a separate diagnostics path, never in the publication allowlist or as an unvalidated GitHub output key.

## Verification modes

### Historical/static baseline

Existing frozen supported artifacts and `analyze-supported.json` remain independent of rolling production. Their full old expected answers must continue passing unchanged, with mutation rejection. Controlled offline `--conformance` overrides remain strict; they must not silently select stale-input mode.

### Current snapshot differential validation

Run the independent Go reference on all selected input cases, including when the upstream static suite is current. A same-snapshot golden mismatch is always a failure. A coherent older suite is reported explicitly as stale, and only its inputs are reused; original bytes and old expected metadata are never rewritten or represented as current official golden answers.

The new reference result is a separately identified derived artifact with actual current build/base/model identity, checked by the strict current-result validator. It is not persisted as a replacement upstream fixture.

### Verify-only

Validate artifact hashes and manifest first, use that manifest's immutable upstream SHA to acquire raw data/reference sources, and apply the same differential mode. Preserve no-write semantics for production files and result outputs. Frozen golden testing may use the strict static path without a live reference. Clearly document runtime/network requirements.

## Coverage contract

Upstream inputs alone can shrink or miss branches. Retain local deterministic cases for scored, partial, strict insufficient, unscorable, not_model, truncation, malformed input rejection and accepted-length boundaries (79/80 and 55% threshold). Derive new-model sample inputs deterministically from validated raw bank examples when available, with bounds and explicit coverage checks. Reference and candidate independently parse those raw strings.

Require the reference result set to match input case identity and count exactly, be finite, and bind the current snapshot. No top-1-only comparisons, ignored tail ranking, missing null fields or automatic tolerance widening.

## Failure and publication behavior

- Reference acquisition, module checksum, build, execution, timeout, output-size, JSON, binding, branch-coverage or semantic failure rejects the candidate.
- Before publication, failure leaves production five-file bytes untouched and emits no success result or deployment SHA.
- Preserve existing separate writer and normal fast-forward race protection. Candidate/reference code never runs in the writer.
- Failed fresh staging is managed by the existing bounded staging lifecycle; no broad cleanup or destructive Git operations.

## Alternatives and trade-offs

- Waiting on upstream: retains existing guarantees but repeats an already observed update-blocking condition.
- Dropping bindings or editing timestamps: loses evidence and does not address model/base changes.
- Regenerating answers with shared TypeScript: useful packaging evidence but circular for scoring validation.
- Python/Rust official references: independent but larger environment/dependency cost than Go for this repository.
- Locally duplicating the algorithm: greater independent ownership, substantially higher drift and maintenance cost.

Go is preferred conditional on the feasibility experiment establishing actual parity. Fetching both implementations at the same SHA preserves compatibility but does not protect against deliberately coordinated upstream changes; the existing upstream trust boundary remains.

## Compatibility, spec and rollback

Update `.trellis/spec/backend/lmfpd-auto-sync.md` and the relevant README maintenance instructions to describe differential validation accurately. This deliberately replaces the old requirement that every rolling update must have fresh committed expected answers; it preserves the prohibition on self-generated acceptance.

Rollback consists of reverting only the repair's source/workflow changes with a normal reviewed change and retaining the last valid five-file snapshot. If production artifacts have been updated, restore all five as one coherent ordinary commit, never a partial detector rollback. Remove the added candidate Go setup in the same rollback; no global environment migration is involved.

## Approval boundary

After artifact review, request approval to implement this design, introduce the candidate-only Go toolchain/module, and run isolated real-snapshot validations. No git commit, push, remote workflow dispatch, repository setting change or upstream issue creation is included. Cloud deployment success must be separately observed after an authorized publication.
