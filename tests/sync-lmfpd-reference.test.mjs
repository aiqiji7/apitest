import assert from 'node:assert/strict'
import { readFile, mkdtemp, writeFile, rm, mkdir, chmod } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import path from 'node:path'
import test from 'node:test'
import * as validation from '../scripts/lib/lmfpd-sync-validation.mjs'
import { buildGoReference, parseReferenceOutput, runReferenceProcess, validateGoModule, GO_REFERENCE_FILES } from '../scripts/lib/lmfpd-go-reference.mjs'
import { referenceCases, validateReferenceCoverage, newModelCases } from '../scripts/lib/lmfpd-reference-cases.mjs'
import { artifactPaths, verifyArtifacts, verifyOnly, publishCandidate, sync, parseArgs, ARTIFACTS, fetchRaw } from '../scripts/sync-lmfpd.mjs'

const golden = new URL('./fixtures/lmfpd-sync/', import.meta.url)
const suite = JSON.parse(await readFile(new URL('analyze-supported.json', golden)))
const bank = JSON.parse(await readFile(new URL('supported/assets/data/lmfpd/models.json', golden)))
const detector = validation.validateDetectorBinary(await readFile(new URL('supported/assets/data/lmfpd/shared_detector.bin', golden)))
const later = () => {
  const b = structuredClone(bank), d = structuredClone(detector)
  b.built_at = d.bank_built_at = '2026-11-29T06:23:30.572768+00:00'
  d.base_sha256 = 'a'.repeat(64)
  return { bank: b, detector: d }
}

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const owned = []
const scratch = async () => { const p = await mkdtemp('/tmp/opencode/lmfpd-reference-test-'); owned.push(p); return p }
test.after(async () => { for (const dir of owned) await rm(dir, { recursive: true, force: true }) })
const conformance = value => ({ bytes: Buffer.from(JSON.stringify(value)), origin: 'test original golden suite' })

test('coherent older expected answers become inputs only; current and malformed suites cannot downgrade', () => {
  assert.equal(typeof validation.classifyConformance, 'function', 'rolling snapshots need explicit suite classification')
  assert.equal(validation.classifyConformance(suite, bank, detector).mode, 'static-current')
  const next = later()
  assert.equal(validation.classifyConformance(suite, next.bank, next.detector).mode, 'stale-inputs')
  for (const change of [
    s => { s.data.built_at = next.bank.built_at },
    s => { s.data.built_at = '2027-01-01T00:00:00Z' },
    s => { s.cases[1].expected.model_version.base_sha256 = 'b'.repeat(64) },
    s => { s.cases[0].expected.results.pop() },
    s => { s.cases[0].outputs[0].expected_count = 1.5 },
    s => { s.cases[0].strict = 'false' },
    s => { s.cases[0].expected.results[1].score = Infinity },
    s => { s.cases[0].expected.results[1].model = s.cases[0].expected.results[0].model },
    s => { s.cases[0].expected.evidence.extra = true },
    s => { s.cases = s.cases.filter(c => c.expected.decision !== 'not_model') },
    s => { s.cases.splice(1, 1) },
    s => { s.cases = [] },
  ]) {
    const mutated = structuredClone(suite)
    change(mutated)
    assert.throws(() => validation.classifyConformance(mutated, next.bank, next.detector))
  }
  // Rankings have score order, which is deliberately different from bank order.
  assert.notDeepEqual(suite.cases[0].expected.results.map(r => r.model), bank.models.map(m => m.id))
})

test('reference result validation rejects missing, reordered, nonfinite, unbound and altered-input results', () => {
  const cases = suite.cases.map(({ name, strict, outputs }) => ({ name, strict, outputs }))
  const result = { built_at: bank.built_at, cases: suite.cases.map(c => ({ name: c.name, analysis: structuredClone(c.expected) })) }
  validation.validateReferenceResults(result, cases, bank, detector)
  const input = Buffer.from(JSON.stringify({ data_dir: '/local/raw', cases }))
  const encode = value => JSON.stringify({ ...value, input_sha256: sha(input) })
  assert.deepEqual(parseReferenceOutput(encode(result), input, cases, bank, detector), result)
  for (const mutate of [
    r => { r.cases.pop() }, r => { r.cases.reverse() }, r => { r.cases[0].name = 'other' },
    r => { r.cases[0].analysis.results[1].score = Infinity }, r => { r.built_at = '2020-01-01' },
    r => { r.cases[0].analysis.model_version.base_sha256 = 'c'.repeat(64) },
    r => { r.cases[0].analysis.results.pop() }, r => { delete r.cases[0].analysis.sequence },
    r => { r.cases[0].analysis.evidence.extra = 1 },
  ]) {
    const copy = structuredClone(result); mutate(copy)
    assert.throws(() => validation.validateReferenceResults(copy, cases, bank, detector))
  }
  assert.throws(() => parseReferenceOutput(encode(result), Buffer.from(`${input} `), cases, bank, detector), /input digest/)
  assert.throws(() => parseReferenceOutput('', input, cases, bank, detector), /JSON/)
  assert.throws(() => parseReferenceOutput(encode(result).replace('5.359608993085408', '1e999'), input, cases, bank, detector), /numeric mismatch/)
})

test('reference subprocess fails closed on timeout, nonzero, empty output and output bounds', () => {
  assert.equal(runReferenceProcess(process.execPath, ['-e', 'process.stdout.write("ok")']), 'ok')
  for (const [code, options, expected] of [
    ['setInterval(() => {}, 1000)', { timeout: 50 }, /ETIMEDOUT/],
    ['process.stderr.write("sdk failure"); process.exit(7)', {}, /exit 7.*sdk failure/s],
    ['process.exit(0)', {}, /empty output/],
    ['process.stdout.write("x".repeat(100000))', { maxBuffer: 100 }, /ENOBUFS/],
  ]) assert.throws(() => runReferenceProcess(process.execPath, ['-e', code], options), expected)
  assert.throws(() => runReferenceProcess('/nonexistent/go-reference', []), /ENOENT/)
})

test('Go module and checksum gate pins the reviewed dependency closure', () => {
  const mod = Buffer.from('module github.com/Ikaleio/dubias/sdk/go\n\ngo 1.23\n\nrequire github.com/klauspost/compress v1.18.4\n')
  const sum = Buffer.from('github.com/klauspost/compress v1.18.4 h1:RPhnKRAQ4Fh8zU2FY/6ZFDwTVTxgJ/EMydqSTzE9a2c=\ngithub.com/klauspost/compress v1.18.4/go.mod h1:R0h/fSBs8DE4ENlcrlib3PsXS61voFxhIs2DeRhCvJ4=\n')
  assert.doesNotThrow(() => validateGoModule(mod, sum))
  for (const [m, s] of [[Buffer.from(mod.toString().replace('1.18.4', '1.18.5')), sum], [mod, Buffer.from(sum.toString().replace('RPhn', 'wrong'))], [Buffer.from(`${mod}\nreplace github.com/klauspost/compress => /tmp/other`), sum]]) assert.throws(() => validateGoModule(m, s))
  assert.ok(GO_REFERENCE_FILES.includes('go.sum'))
  assert.ok(GO_REFERENCE_FILES.every(f => !f.includes('test') && !f.includes('/') && !f.includes('..')))
})

test('local durable cases keep raw input identity and explicit branch/boundary coverage', () => {
  const before = JSON.stringify(suite)
  const cases = referenceCases(suite)
  assert.equal(JSON.stringify(suite), before)
  assert.equal(cases.length, suite.cases.length + 11)
  assert.deepEqual(cases[0].outputs, suite.cases[0].outputs)
  assert.ok(cases.every(c => !Object.hasOwn(c, 'expected')))
  assert.equal(cases.find(c => c.name === 'local/boundary-55pct-at').outputs[0].text.split(', ').length, 111)
  assert.equal(cases.find(c => c.name === 'local/boundary-55pct-at').outputs[0].expected_count, 201)
  assert.throws(() => validateReferenceCoverage({ cases: [] }), /coverage/)
})

// Deliberate test double: these transport/orchestration tests do not assert Go
// independence. Real scorer parity is exercised by fixed-SHA integration runs.
function referenceDouble(cases, currentBank, currentDetector) {
  const localTemplates = new Map([
    ['strict-three', ['scored', 3]], ['strict-short', ['unscorable', 2]], ['partial-two', ['partial', 2]],
    ['strict-overlength', ['scored', 3]], ['relaxed-overlength', ['scored', 3]],
    ['boundary-79', ['unscorable', 0]], ['boundary-80', ['partial', 1]], ['boundary-55pct-below', ['unscorable', 0]],
    ['boundary-55pct-at', ['partial', 1]], ['boundary-55pct-above', ['partial', 1]], ['not-model-sorted', ['not_model', 3]],
  ])
  const result = { built_at: currentBank.built_at, cases: cases.map(item => {
    const original = suite.cases.find(c => `upstream/${c.name}` === item.name)
    let a
    if (original) a = structuredClone(original.expected)
    else {
      const [decision, used] = localTemplates.get(item.name.slice(6))
      a = structuredClone(suite.cases.find(c => c.expected.decision === decision && c.expected.used_outputs === used).expected)
      const parsed = item.name.endsWith('strict-overlength') ? 201 : item.name.endsWith('relaxed-overlength') ? 100 : item.name.includes('below') || item.name.endsWith('-79') ? 0 : item.name.endsWith('-80') ? 80 : item.name.endsWith('-at') ? 111 : 112
      a.diagnostics = item.outputs.map((o, index) => ({ index, parsed_numbers: index < used ? parsed : 0, minimum_numbers: Math.max(80, Math.ceil(o.expected_count * .55)), accepted: index < used, raw_out_of_range_count: 0 }))
    }
    a.model_version.base_sha256 = currentDetector.base_sha256
    return { name: item.name, analysis: a }
  }) }
  return { result, provenance: { test_double: true } }
}

async function futureArtifacts() {
  const dir = await scratch()
  await publishCandidate(artifactPaths(new URL('supported/', golden).pathname), path.join(dir, 'future'))
  const paths = artifactPaths(path.join(dir, 'future'))
  const b = structuredClone(bank); b.built_at = '2026-11-29T06:23:30.572768+00:00'
  await writeFile(paths.models, JSON.stringify(b))
  const bytes = await readFile(paths.detector), length = bytes.readUInt32LE(0), start = Math.ceil((4 + length) / 4) * 4
  const header = JSON.parse(bytes.subarray(4, length + 4)); header.bank_built_at = b.built_at
  header.base_sha256 = header.calibration.binding.base_sha256 = 'a'.repeat(64)
  const json = Buffer.from(JSON.stringify(header)), nextStart = Math.ceil((4 + json.length) / 4) * 4
  const updated = Buffer.alloc(nextStart + bytes.length - start); updated.writeUInt32LE(json.length); json.copy(updated, 4); bytes.copy(updated, nextStart, start)
  await writeFile(paths.detector, updated)
  const version = JSON.parse(await readFile(paths.version)); version.built_at = b.built_at; version.detector_sha256 = sha(updated); version.models_sha256 = sha(await readFile(paths.models))
  // Synthetic local cases are a transport double on BOTH sides. Never derive
  // expected scores from the candidate. Upstream real cases still use the
  // unchanged independent historical golden answers above.
  const localCases = referenceCases(suite).filter(c => c.name.startsWith('local/'))
  const stub = referenceDouble(localCases, b, { base_sha256: 'a'.repeat(64) })
  const localMap = {}
  localCases.forEach((c, i) => {
    const outputs = validation.prepareOutputs(c.outputs, c.strict, { parseNumbers: text => text.split(',').map(Number) })
    localMap[JSON.stringify({ strict: c.strict, outputs })] = stub.result.cases[i].analysis
  })
  const code = `${await readFile(paths.bundle, 'utf8')}\n;(()=>{const old=LMFPD.analyzeSharedOutputs;const local=${JSON.stringify(localMap)};LMFPD={...LMFPD,analyzeSharedOutputs:(outputs,bank,detector,options)=>{const a=local[JSON.stringify({strict:!options.allowPartial,outputs})];return a?JSON.parse(JSON.stringify(a)):old(outputs,bank,detector,options)}};window.LMFPD=LMFPD;})();\n`
  await writeFile(paths.bundle, code); version.bundle_sha256 = sha(code)
  await writeFile(paths.version, JSON.stringify(version))
  return paths
}

test('coherent stale suite passes only with independent-result provider; matching wrong golden still fails', async () => {
  const paths = await futureArtifacts()
  const reference = async ({ cases, bank, detector }) => referenceDouble(cases, bank, detector)
  const result = await verifyArtifacts(paths, { conformance: conformance(suite), reference })
  assert.equal(result.ok, true, JSON.stringify(result))
  assert.equal(result.info.mode, 'stale-inputs')
  assert.equal(result.rows.length, suite.cases.length + 11)
  assert.equal((await verifyArtifacts(paths, { conformance: conformance(suite) })).ok, false, 'no implicit static downgrade')
  // Synthetic generation identity only; no scores are computed or regenerated.
  const matching = structuredClone(suite)
  matching.data.built_at = '2026-11-29T06:23:30.572768+00:00'
  for (const c of matching.cases) c.expected.model_version.base_sha256 = 'a'.repeat(64)
  const current = await verifyArtifacts(paths, { conformance: conformance(matching), reference })
  assert.equal(current.ok, true, JSON.stringify(current))
  assert.equal(current.info.mode, 'static-current')
  const wrong = structuredClone(suite); wrong.cases[0].expected.results[1].score += .01
  const currentPaths = artifactPaths(new URL('supported/', golden).pathname)
  const bad = await verifyArtifacts(currentPaths, { conformance: conformance(wrong), reference })
  assert.equal(bad.ok, false)
  assert.ok(bad.checks.some(c => !c.ok && /official-golden/.test(c.detail)), JSON.stringify(bad))
})

test('candidate-only non-top score/probability/order/missing/extra mutations fail even with recomputed bundle digest', async () => {
  for (const mutation of [
    'a.results[1].score += .01', 'a.results[1].probability += .01',
    '[a.results[1],a.results[2]] = [a.results[2],a.results[1]]', 'a.extra = true',
    'delete a.results[1]',
  ]) {
    const paths = await futureArtifacts()
    const code = `${await readFile(paths.bundle, 'utf8')}\n;(()=>{const old=LMFPD.analyzeSharedOutputs;const api={...LMFPD,analyzeSharedOutputs:(...args)=>{const a=old(...args);if(a.results.length){${mutation}}return a}};LMFPD=api;window.LMFPD=api;})();\n`
    await writeFile(paths.bundle, code)
    const version = JSON.parse(await readFile(paths.version)); version.bundle_sha256 = sha(code); await writeFile(paths.version, JSON.stringify(version))
    const result = await verifyArtifacts(paths, { conformance: conformance(suite), reference: async ({ cases, bank, detector }) => referenceDouble(cases, bank, detector) })
    assert.equal(result.ok, false, mutation)
    assert.ok(result.rows.some(r => !r.ok), JSON.stringify(result))
  }
})

test('new-model inputs require same-SHA bounded raw reference, digest and three original sample strings', async () => {
  const b = structuredClone(bank); b.models.push({ ...b.models[0], id: 'new-model' })
  const samples = Array.from({ length: 3 }, (_, i) => ({ id: `original-${i}`, text: `original raw sample ${i}`, expected_count: 201 }))
  const bytes = Buffer.from(JSON.stringify({ id: 'record', model: { id: 'new-model' }, samples }))
  b.reference_sha256 = sha(bytes)
  const d = { ...detector, source_reference_sha256: sha(bytes) }, source = { ref: 'f'.repeat(40), upstream: '/git' }
  let reads = 0
  const read = async (name, selected, limits) => {
    reads++; assert.equal(name, 'data/unified_reference.jsonl'); assert.deepEqual(selected, source); assert.equal(limits.maxBytes, 64 * 1024 * 1024)
    return bytes
  }
  const cases = await newModelCases(suite, b, d, source, read)
  assert.deepEqual(cases[0].outputs, samples.map(({ text, expected_count }) => ({ text, expected_count })))
  assert.equal(reads, 1)
  await assert.rejects(newModelCases(suite, b, d, source, async () => Buffer.from('corrupt')), /SHA-256/)
  await assert.rejects(newModelCases(suite, b, detector, source, read), /binding/)
  const short = Buffer.from(JSON.stringify({ model: { id: 'new-model' }, samples: samples.slice(0, 2) }))
  await assert.rejects(newModelCases(suite, { ...b, reference_sha256: sha(short) }, { ...d, source_reference_sha256: sha(short) }, source, async () => short), /no three-sample/)
})

test('default sync accepts a coherent stale candidate with successful reference and preserves all bytes on reference failure', async () => {
  const base = await scratch(), upstream = path.join(base, 'upstream')
  await mkdir(upstream)
  const paths = await futureArtifacts()
  const files = {
    'data/unified_bank.json': await readFile(paths.models), 'data/shared_detector.bin': await readFile(paths.detector),
    'sdk/conformance/analyze.json': Buffer.from(JSON.stringify(suite)), LICENSE: await readFile(paths.license),
  }
  for (const name of ['shared-detector.ts', 'positional.ts', 'fingerprint-core.js', 'challenge-browser.js', 'detector-codec.ts', 'rerank.ts', 'rerank-wasm.ts', 'types.ts']) files[`shared/${name}`] = Buffer.from('// transport fixture only')
  for (const [name, bytes] of Object.entries(files)) { await mkdir(path.dirname(path.join(upstream, name)), { recursive: true }); await writeFile(path.join(upstream, name), bytes) }
  const git = args => execFileSync('git', ['-C', upstream, ...args], { encoding: 'utf8' }).trim()
  git(['init', '-q']); git(['add', '.']); git(['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'transport fixture'])
  const ref = git(['rev-parse', 'HEAD'])
  const root = path.join(base, 'baseline'); await publishCandidate(artifactPaths(new URL('supported/', golden).pathname), root)
  const build = async (_, out, selected) => writeFile(out, (await readFile(paths.bundle, 'utf8')).replaceAll('1e58ed83c1cde17f88cba89560ad4d083042ae92', selected))
  const before = await Promise.all(Object.values(artifactPaths(root)).map(async p => sha(await readFile(p))))
  const options = suffix => parseArgs(['--ref', ref, '--upstream', upstream, '--artifact-root', path.join(base, suffix), '--result-file', path.join(base, `${suffix}.json`)])
  const ok = await sync(options('ok'), { root, build, reference: async ({ cases, bank, detector }) => referenceDouble(cases, bank, detector) })
  assert.deepEqual(ok, { upstream_ref: ref, changed: true })
  const out = path.join(base, 'ok')
  const publishedBefore = await Promise.all(Object.values(artifactPaths(out)).map(async p => sha(await readFile(p))))
  const verified = await verifyOnly(parseArgs(['--verify-only', '--artifact-root', out, '--upstream', upstream]), { reference: async ({ cases, bank, detector }) => referenceDouble(cases, bank, detector) })
  assert.equal(verified.ok, true)
  assert.deepEqual(await Promise.all(Object.values(artifactPaths(out)).map(async p => sha(await readFile(p)))), publishedBefore)
  await assert.rejects(verifyOnly(parseArgs(['--verify-only', '--artifact-root', out, '--ref', 'f'.repeat(40)])), /does not match/)
  for (const [i, reference] of [
    async () => { throw new Error('reference timed out') },
    async () => ({ result: { built_at: bank.built_at, cases: [] } }),
    async ({ cases, bank, detector }) => { const r = referenceDouble(cases, bank, detector); r.result.cases[0].analysis.results[1].score = Infinity; return r },
    async ({ cases, bank, detector }) => { const r = referenceDouble(cases, bank, detector); cases[0].outputs[0].text = 'altered'; return r },
  ].entries()) {
    const opt = options(`failed-${i}`)
    await assert.rejects(sync(opt, { root, build, reference }), /Verification failed/)
    await assert.rejects(readFile(path.join(opt.artifactRoot, ARTIFACTS.version)), /ENOENT/)
    await assert.rejects(readFile(opt.resultFile), /ENOENT/)
    assert.deepEqual(await Promise.all(Object.values(artifactPaths(root)).map(async p => sha(await readFile(p)))), before)
  }
  const mutationOptions = options('candidate-score-failure')
  await assert.rejects(sync(mutationOptions, { root,
    reference: async ({ cases, bank, detector }) => referenceDouble(cases, bank, detector),
    build: async (...args) => {
      await build(...args)
      const code = `${await readFile(args[1], 'utf8')}\n;(()=>{const old=LMFPD.analyzeSharedOutputs;LMFPD={...LMFPD,analyzeSharedOutputs:(...args)=>{const a=old(...args);if(a.results.length)a.results[1].score+=.01;return a}};window.LMFPD=LMFPD})();`
      await writeFile(args[1], code)
    },
  }), /Verification failed/)
  await assert.rejects(readFile(mutationOptions.resultFile), /ENOENT/)
  await assert.rejects(readFile(path.join(mutationOptions.artifactRoot, ARTIFACTS.version)), /ENOENT/)
  assert.deepEqual(await Promise.all(Object.values(artifactPaths(root)).map(async p => sha(await readFile(p)))), before)
})

test('bounded same-SHA transport rejects oversize responses before source staging', async () => {
  const urls = []
  await assert.rejects(fetchRaw('f'.repeat(40), 'sdk/go/analysis.go', async url => {
    urls.push(url)
    return { ok: true, headers: { get: () => '2048' }, arrayBuffer: async () => { throw new Error('must reject before reading') } }
  }, { maxBytes: 1024 }), /exceeds 1024/)
  assert.equal(urls.length, 2)
  assert.ok(urls.every(u => u.includes('f'.repeat(40))))
  await assert.rejects(fetchRaw('f'.repeat(40), 'data/unified_reference.jsonl', async () => new Response('x'.repeat(100)), { maxBytes: 99 }), /exceeds 99/)
})

test('reference builder stages only fixed-SHA raw inputs and SDK, verifies modules, and isolates process environment', async () => {
  // Fake executable tests the orchestration contract only. The real Go build
  // and complete parity were measured separately against the official SHA.
  const stage = await scratch(), go = path.join(stage, 'fake-go')
  const mod = 'module github.com/Ikaleio/dubias/sdk/go\n\ngo 1.23\n\nrequire github.com/klauspost/compress v1.18.4\n'
  const sum = 'github.com/klauspost/compress v1.18.4 h1:RPhnKRAQ4Fh8zU2FY/6ZFDwTVTxgJ/EMydqSTzE9a2c=\ngithub.com/klauspost/compress v1.18.4/go.mod h1:R0h/fSBs8DE4ENlcrlib3PsXS61voFxhIs2DeRhCvJ4=\n'
  const cases = suite.cases.map(({ name, strict, outputs }) => ({ name, strict, outputs }))
  const analyses = { built_at: bank.built_at, cases: suite.cases.map(c => ({ name: c.name, analysis: c.expected })) }
  const executable = `#!${process.execPath}\nconst fs=require('node:fs');const crypto=require('node:crypto');let text='';process.stdin.on('data',b=>text+=b);process.stdin.on('end',()=>{process.stdout.write(JSON.stringify({...${JSON.stringify(analyses)},input_sha256:crypto.createHash('sha256').update(text).digest('hex')}))});`
  const code = `#!${process.execPath}\nconst fs=require('node:fs');const args=process.argv.slice(2);fs.appendFileSync('calls.jsonl',JSON.stringify({args,env:process.env})+'\\n');if(args[0]==='version') console.log('go version go1.26.11 linux/amd64');else if(args[0]==='build'){fs.writeFileSync(args[args.indexOf('-o')+1],${JSON.stringify(executable)});fs.chmodSync(args[args.indexOf('-o')+1],0o700)}else if(args[0]==='list')console.log('github.com/Ikaleio/dubias/sdk/go\\ngithub.com/klauspost/compress v1.18.4');else if(args[1]==='verify')console.log('all modules verified');else console.log(JSON.stringify({Path:'github.com/klauspost/compress',Version:'v1.18.4',Sum:'h1:RPhnKRAQ4Fh8zU2FY/6ZFDwTVTxgJ/EMydqSTzE9a2c=',GoModSum:'h1:R0h/fSBs8DE4ENlcrlib3PsXS61voFxhIs2DeRhCvJ4='}));`
  await writeFile(go, code); await chmod(go, 0o700)
  const reads = [], source = { ref: 'e'.repeat(40), upstream: '/immutable' }
  const license = await readFile(new URL('supported/assets/vendor/lmfpd/LICENSE', golden))
  const originalBank = await readFile(new URL('supported/assets/data/lmfpd/models.json', golden))
  const originalDetector = await readFile(new URL('supported/assets/data/lmfpd/shared_detector.bin', golden))
  const evidence = await buildGoReference({ stage, source, bankBytes: originalBank, detectorBytes: originalDetector, bank, detector, cases,
    env: { PATH: process.env.PATH, GO_BIN: go, GITHUB_TOKEN: 'must-not-leak', GOFLAGS: '-mod=mod', GOTOOLCHAIN: 'auto', GONOSUMDB: '*', HOME: '/must-not-use' },
    readSource: async (name, selected, limits) => {
      reads.push(name); assert.deepEqual(selected, source); assert.ok(limits.maxBytes <= 512 * 1024)
      return name === 'LICENSE' ? license : Buffer.from(name.endsWith('go.mod') ? mod : name.endsWith('go.sum') ? sum : '// fixture SDK source only')
    },
  })
  assert.deepEqual(evidence.result, analyses)
  assert.deepEqual(reads.sort(), [...GO_REFERENCE_FILES.map(f => `sdk/go/${f}`), 'LICENSE'].sort())
  assert.equal(evidence.provenance.sources.length, GO_REFERENCE_FILES.length)
  const calls = (await readFile(path.join(stage, 'go-reference/sdk/calls.jsonl'), 'utf8')).trim().split('\n').map(JSON.parse)
  assert.deepEqual(calls.map(c => c.args[0]), ['version', 'mod', 'mod', 'list', 'build'])
  for (const { env } of calls) {
    assert.equal(env.GITHUB_TOKEN, undefined); assert.equal(env.GOTOOLCHAIN, 'local'); assert.equal(env.GOFLAGS, '-mod=readonly -modcacherw')
    assert.equal(env.GOENV, 'off'); assert.equal(env.GOWORK, 'off'); assert.equal(env.GONOSUMDB, ''); assert.equal(env.CGO_ENABLED, '0')
    assert.ok(env.HOME.startsWith(stage)); assert.ok(env.GOMODCACHE.startsWith(stage)); assert.ok(env.GOCACHE.startsWith(stage))
  }
  assert.equal(calls.at(-1).env.GOPROXY, 'off')
  assert.ok(calls.at(-1).args.includes('-mod=readonly'))
  const wrapper = await readFile(path.join(stage, 'go-reference/sdk/cmd/apitest-reference/main.go'), 'utf8')
  assert.match(wrapper, /Sources: \[\]string\{input.DataDir\}/); assert.match(wrapper, /detector.Analyze\(item.Outputs, item.Strict\)/)
  assert.doesNotMatch(wrapper, /lmfpd\.Detect\s*\(|ParseNumbers\s*\(|canonicalAnalysis\s*\(|json:"expected"/)
})
