import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { validateCaseInputs, validateReferenceResults } from './lmfpd-sync-validation.mjs'

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const fail = message => { throw new Error(`Go reference: ${message}`) }
export const GO_REFERENCE_FILES = Object.freeze([
  'analysis.go', 'challenge.go', 'codec.go', 'data.go', 'features.go',
  'lmfpd.go', 'ranker.go', 'rerank.go', 'rerank_context.go', 'rerank_sequence.go',
  'request.go', 'sample.go', 'templates.json', 'go.mod', 'go.sum',
])
const MODULE = 'github.com/Ikaleio/dubias/sdk/go'
const DEPENDENCY = 'github.com/klauspost/compress v1.18.4'
const SUM = 'h1:RPhnKRAQ4Fh8zU2FY/6ZFDwTVTxgJ/EMydqSTzE9a2c='
const MOD_SUM = 'h1:R0h/fSBs8DE4ENlcrlib3PsXS61voFxhIs2DeRhCvJ4='

export function validateGoModule(mod, sum) {
  if (mod.toString().trim().replace(/\r/g, '') !== `module ${MODULE}\n\ngo 1.23\n\nrequire ${DEPENDENCY}`) fail('unsupported go.mod identity/dependency; review upstream SDK changes.')
  const expected = [`${DEPENDENCY} ${SUM}`, `${DEPENDENCY}/go.mod ${MOD_SUM}`].sort()
  if (JSON.stringify(sum.toString().trim().split(/\r?\n/).sort()) !== JSON.stringify(expected)) fail('go.sum dependency checksum mismatch.')
}

/** Bounded process seam also used by failure regression tests; never a shell. */
export function runReferenceProcess(command, args, options = {}) {
  const { label = args.join(' '), timeout = 30_000, maxBuffer = 32 * 1024 * 1024, ...rest } = options
  const result = spawnSync(command, args, { ...rest, encoding: 'utf8', timeout, maxBuffer, killSignal: 'SIGKILL', stdio: ['pipe', 'pipe', 'pipe'] })
  if (result.error || result.status !== 0 || result.signal) fail(`${label} failed (${result.error?.code ?? result.signal ?? `exit ${result.status}`}): ${(result.stderr || result.error?.message || '').slice(0, 3000)}`)
  if (!result.stdout.trim()) fail(`${label} returned empty output.`)
  return result.stdout
}

export function parseReferenceOutput(text, inputBytes, cases, bank, detector) {
  let result
  try { result = JSON.parse(text) } catch (error) { fail(`invalid result JSON: ${error.message}`) }
  if (!result || result.input_sha256 !== sha256(inputBytes)) fail('input digest mismatch.')
  const { input_sha256, ...analysis } = result
  validateReferenceResults(analysis, cases, bank, detector)
  return analysis
}

/** Acquires only the audited fixed source closure through sync's immutable reader. */
export async function buildGoReference({ stage, source, readSource, bankBytes, detectorBytes, bank, detector, cases, env = process.env }) {
  validateCaseInputs(cases)
  if (!/^[0-9a-f]{40}$/.test(source.ref)) fail('source ref must be a full SHA.')
  const dir = path.join(stage, 'go-reference')
  const dataDir = path.join(dir, 'data'), moduleDir = path.join(dir, 'sdk')
  await mkdir(dataDir, { recursive: true }); await mkdir(moduleDir)
  const sources = await Promise.all(GO_REFERENCE_FILES.map(async name => {
    const bytes = await readSource(`sdk/go/${name}`, source, { maxBytes: 512 * 1024 })
    if (!Buffer.isBuffer(bytes) || bytes.length === 0 || bytes.length > 512 * 1024) fail(`invalid/oversize source sdk/go/${name}.`)
    return { name, bytes }
  }))
  const bytesFor = name => sources.find(s => s.name === name).bytes
  validateGoModule(bytesFor('go.mod'), bytesFor('go.sum'))
  for (const { name, bytes } of sources) await writeFile(path.join(moduleDir, name), bytes)
  // Preserve MIT notice with the reused official source, including its history.
  const license = await readSource('LICENSE', source, { maxBytes: 64 * 1024 })
  if (!['MIT License', 'Copyright (c) 2026 xqy2006', 'Permission is hereby granted, free of charge', 'THE SOFTWARE IS PROVIDED "AS IS"'].every(s => license.includes(s))) fail('missing MIT license/copyright.')
  await writeFile(path.join(moduleDir, 'LICENSE'), license)
  await writeFile(path.join(dataDir, 'unified_bank.json'), bankBytes)
  await writeFile(path.join(dataDir, 'shared_detector.bin'), detectorBytes)
  const cmdDir = path.join(moduleDir, 'cmd', 'apitest-reference')
  await mkdir(cmdDir, { recursive: true })
  const wrapper = new URL('../lmfpd-reference/main.go', import.meta.url)
  await copyFile(wrapper, path.join(cmdDir, 'main.go'))
  // Explicit task-local caches may be reused. Default caches are owned by stage.
  const goEnv = {
    PATH: env.PATH, ...(env.SYSTEMROOT ? { SYSTEMROOT: env.SYSTEMROOT } : {}), TMPDIR: dir, HOME: dir,
    // Writable permissions apply only to our cache directories, so ordinary
    // staging cleanup can remove them. Module resolution remains read-only.
    GOTOOLCHAIN: 'local', GOENV: 'off', GOWORK: 'off', GOFLAGS: '-mod=readonly -modcacherw', GOTELEMETRY: 'off',
    GOCACHE: env.LMFPD_GO_CACHE ? path.resolve(env.LMFPD_GO_CACHE) : path.join(dir, 'cache'),
    GOMODCACHE: env.LMFPD_GO_MODCACHE ? path.resolve(env.LMFPD_GO_MODCACHE) : path.join(dir, 'modules'),
    GOPATH: path.join(dir, 'gopath'), GOPROXY: 'https://proxy.golang.org', GOSUMDB: 'sum.golang.org',
    GOPRIVATE: '', GONOSUMDB: '', GONOPROXY: '', CGO_ENABLED: '0',
  }
  for (const cache of [goEnv.GOCACHE, goEnv.GOMODCACHE]) await mkdir(cache, { recursive: true })
  // Do not inherit credential/config/compiler/toolchain/module bypass variables.
  for (const key of ['HTTPS_PROXY', 'HTTP_PROXY', 'ALL_PROXY', 'NO_PROXY', 'https_proxy', 'http_proxy', 'all_proxy', 'no_proxy', 'SSL_CERT_FILE', 'SSL_CERT_DIR']) if (env[key]) goEnv[key] = env[key]
  const go = env.GO_BIN || 'go'
  const run = (args, extra = {}) => runReferenceProcess(go, args, { cwd: moduleDir, env: goEnv, timeout: 120_000, maxBuffer: 1024 * 1024, ...extra })
  const version = run(['version']).trim()
  if (!/^go version go1\.(?:2[3-9]|[3-9]\d)\.\d+ (?:linux|darwin|windows)\/amd64$/.test(version)) fail(`unsupported toolchain ${version}; use Go >=1.23 on amd64 (CI pins 1.26.11).`)
  const download = JSON.parse(run(['mod', 'download', '-json', 'github.com/klauspost/compress@v1.18.4']))
  if (download.Path !== 'github.com/klauspost/compress' || download.Version !== 'v1.18.4' || download.Sum !== SUM || download.GoModSum !== MOD_SUM || download.Error) fail('downloaded module identity/checksum mismatch.')
  const verified = run(['mod', 'verify']).trim()
  if (verified !== 'all modules verified') fail(`module verification failed: ${verified}`)
  const modules = run(['list', '-m', 'all']).trim().split(/\r?\n/)
  if (JSON.stringify(modules) !== JSON.stringify([MODULE, DEPENDENCY])) fail(`unexpected module closure: ${modules}`)
  const binary = path.join(dir, process.platform === 'win32' ? 'reference.exe' : 'reference')
  // Build is normally silent, so use native spawn result rather than requiring stdout.
  const built = spawnSync(go, ['build', '-mod=readonly', '-trimpath', '-o', binary, './cmd/apitest-reference'], { cwd: moduleDir, env: { ...goEnv, GOPROXY: 'off' }, timeout: 120_000, maxBuffer: 1024 * 1024, encoding: 'utf8', killSignal: 'SIGKILL' })
  if (built.error || built.status !== 0) fail(`build failed: ${built.error?.message ?? built.stderr}`)
  for (const { name, bytes } of sources) if (!(await readFile(path.join(moduleDir, name))).equals(bytes)) fail(`source/lockfile changed during build: ${name}`)
  const inputBytes = Buffer.from(JSON.stringify({ data_dir: dataDir, cases }))
  if (inputBytes.length > 8 * 1024 * 1024) fail('input exceeds 8 MiB.')
  const stdout = runReferenceProcess(binary, [], { input: inputBytes, cwd: dir, env: { ...goEnv, GOPROXY: 'off' }, label: 'local Load/Analyze', timeout: 30_000 })
  for (const [name, bytes] of [['unified_bank.json', bankBytes], ['shared_detector.bin', detectorBytes]]) if (!(await readFile(path.join(dataDir, name))).equals(bytes)) fail(`raw data changed during reference execution: ${name}`)
  for (const { name, bytes } of sources) if (!(await readFile(path.join(moduleDir, name))).equals(bytes)) fail(`source changed during reference execution: ${name}`)
  const result = parseReferenceOutput(stdout, inputBytes, cases, bank, detector)
  return { result, provenance: {
    upstream_ref: source.ref, go_version: version, module_verification: verified, modules,
    bank_sha256: sha256(bankBytes), detector_sha256: sha256(detectorBytes), wrapper_sha256: sha256(await readFile(wrapper)),
    sources: sources.map(({ name, bytes }) => ({ path: `sdk/go/${name}`, sha256: sha256(bytes) })),
    license_sha256: sha256(license), input_sha256: sha256(inputBytes),
  } }
}
