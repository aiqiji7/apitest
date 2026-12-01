import { validateCaseInputs } from './lmfpd-sync-validation.mjs'
import { createHash } from 'node:crypto'

// Raw integer sequence from the immutable supported upstream haiku case. These
// are test inputs, never expected analyses; neither candidate nor Go computes them.
// Keep the alternating sequence (not a histogram expansion or sorted sample).
const NUMBERS = [47,203,12,289,156,84,231,19,312,105,248,73,167,326,41,198,82,264,137,355,29,214,91,172,303,118,256,68,185,339,34,227,142,301,77,210,163,49,274,120,8,195,337,61,235,89,152,316,26,178,98,270,145,313,55,222,176,104,281,38,244,129,352,67,189,131,298,51,269,206,86,320,16,273,139,99,347,44,217,170,304,72,328,123,57,242,191,79,151,224,102,288,62,241,168,113,294,35,247,154,318,21,309,96,259,140,181,76,333,27,201,134,324,54,266,111,194,353,88,264,175,60,237,122,290,69,251,159,309,37,212,197,83,327,50,229,142,268,108,295,46,222,136,351,65,278,119,292,30,244,173,101,331,42,258,127,205,87,315,23,310,148,276,64,186,335,33,219,161,298,78,250,138,314,53,225,109,274,72,344,18,262,94,322,124,199,39,267,151,297,85,235,170,117,289,22,204,177,63,328,40,255,143,300,69,216,134,279,98,352,45,271,158,307,11,232,186,103,337,56,245,128,293,74,182,115,355,20,266,141,310,81,258,166,321,28,201,193,75,348,52,238,165,304,36,223]

export function referenceCases(suite) {
  const sample = (n, expected = n) => ({ text: NUMBERS.slice(0, n).join(', '), expected_count: expected })
  const three = () => [sample(201), sample(201), sample(201)]
  const local = [
    { name: 'local/strict-three', strict: true, outputs: three() },
    { name: 'local/strict-short', strict: true, outputs: [sample(201), sample(201), sample(3, 201)] },
    { name: 'local/partial-two', strict: false, outputs: [sample(201), sample(201)] },
    { name: 'local/strict-overlength', strict: true, outputs: three().map(o => ({ ...o, expected_count: 100 })) },
    { name: 'local/relaxed-overlength', strict: false, outputs: three().map(o => ({ ...o, expected_count: 100 })) },
    { name: 'local/boundary-79', strict: false, outputs: [sample(79, 100)] },
    { name: 'local/boundary-80', strict: false, outputs: [sample(80, 100)] },
    { name: 'local/boundary-55pct-below', strict: false, outputs: [sample(110, 201)] },
    { name: 'local/boundary-55pct-at', strict: false, outputs: [sample(111, 201)] },
    { name: 'local/boundary-55pct-above', strict: false, outputs: [sample(112, 201)] },
    { name: 'local/not-model-sorted', strict: false, outputs: Array.from({ length: 3 }, () => ({ text: Array.from({ length: 201 }, (_, i) => i + 1).join(', '), expected_count: 201 })) },
  ]
  const cases = [...suite.cases.map(({ name, strict, outputs }) => ({ name: `upstream/${name}`, strict, outputs: structuredClone(outputs) })), ...local]
  validateCaseInputs(cases)
  return cases
}

/** A new model uses an actual same-SHA raw sample, never invented order from bins. */
export async function newModelCases(suite, bank, detector, source, readSource) {
  const oldIds = new Set(suite.cases.find(c => c.expected.results.length).expected.results.map(r => r.model))
  const model = bank.models.find(m => !oldIds.has(m.id))
  if (!model) return []
  if (!/^[0-9a-f]{64}$/.test(bank.reference_sha256) || bank.reference_sha256 !== detector.source_reference_sha256) throw new Error('Raw reference/bank/detector SHA binding mismatch.')
  // The current raw reference is ~20 MiB. Bound its network/Git acquisition and
  // per-record parsing; growth beyond this reviewed budget fails explicitly.
  const bytes = await readSource('data/unified_reference.jsonl', source, { maxBytes: 64 * 1024 * 1024 })
  const digest = createHash('sha256').update(bytes).digest('hex')
  if (digest !== bank.reference_sha256) throw new Error('Raw new-model reference SHA-256 mismatch.')
  for (const line of bytes.toString('utf8').split('\n')) {
    if (!line.trim()) continue
    if (Buffer.byteLength(line) > 4 * 1024 * 1024) throw new Error('Raw reference record exceeds 4 MiB.')
    const row = JSON.parse(line)
    if (row.model?.id !== model.id || !Array.isArray(row.samples) || row.samples.length < 3) continue
    const item = { name: `local/new-model/${model.id}`, strict: false, outputs: row.samples.slice(0, 3).map(({ text, expected_count }) => ({ text, expected_count })) }
    validateCaseInputs([item])
    console.log(`New-model input evidence: ${JSON.stringify({ upstream_ref: source.ref, model: model.id, reference_sha256: digest, record_id: row.id, sample_ids: row.samples.slice(0, 3).map(s => s.id) })}`)
    return [item]
  }
  throw new Error(`Raw reference has no three-sample input for new model ${model.id}.`)
}

export function validateReferenceCoverage(result) {
  const byName = new Map(result.cases.map(c => [c.name, c.analysis]))
  for (const [name, decision, used] of [
    ['strict-three', 'scored', 3], ['strict-short', 'unscorable', 2], ['partial-two', 'partial', 2],
    ['strict-overlength', 'scored', 3], ['relaxed-overlength', 'scored', 3],
    ['boundary-79', 'unscorable', 0], ['boundary-80', 'partial', 1],
    ['boundary-55pct-below', 'unscorable', 0], ['boundary-55pct-at', 'partial', 1], ['boundary-55pct-above', 'partial', 1],
    ['not-model-sorted', 'not_model', 3],
  ]) {
    const a = byName.get(`local/${name}`)
    if (a?.decision !== decision || a.used_outputs !== used) throw new Error(`Reference coverage failed: local/${name} must be ${decision}/${used}.`)
  }
  for (const [name, parsed] of [['strict-overlength', 201], ['relaxed-overlength', 100], ['boundary-79', 0], ['boundary-80', 80], ['boundary-55pct-below', 0], ['boundary-55pct-at', 111], ['boundary-55pct-above', 112]]) {
    if (byName.get(`local/${name}`).diagnostics[0].parsed_numbers !== parsed) throw new Error(`Reference coverage failed: local/${name} parsed length must be ${parsed}.`)
  }
  for (const { name, analysis } of result.cases.filter(c => c.name.startsWith('local/new-model/'))) {
    const model = name.slice('local/new-model/'.length)
    if (analysis.decision !== 'scored' || analysis.used_outputs !== 3 || !analysis.results.some(r => r.model === model)) throw new Error(`Reference new-model coverage failed: ${model} must have a complete ranking.`)
  }
}
