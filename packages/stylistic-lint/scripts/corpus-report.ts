// Measures every rule against corpus/gold.jsonl: precision and recall per rule, and every miss.
// `bun run corpus` (exit 1 when any case does not match exactly). With STYLISTIC_PRIVATE_CORPUS naming
// a file of the same format, that corpus is measured too: real manuscripts stay out of this public
// repository (corpus/README.md).
//
// A case is one JSON object per line: { "text": "...", "expect": [{ "rule", "text", "replacement"? }] }.
// Only the rules this package emits (`MEASURED_RULES`) are measured. Expectations of other rules
// (spelling and grammar, now LanguageTool's) stay in the corpus for measuring LanguageTool, and are
// skipped here with one summary line.
//
// A finding matches an expectation when the rule and the flagged text are equal; a `replacement` in
// the expectation must equal the finding's. Expect nothing for clean sentences: they catch false
// positives. Grow the corpus with real sentences from real manuscripts (proposal S7).
import { readFileSync } from 'node:fs'
import { createLinter } from '../src/index.js'
import { MEASURED_RULES } from './corpus-report/corpus-report.constants.js'
import { parseCase } from './corpus-report/corpus-report.helpers.js'

/** Runs the linter on every case of one corpus and prints precision and recall per rule. */
export function corpusReport(name: string, content: string): void {
  const lines = content.split('\n').filter((l) => l.trim())
  const linter = createLinter()
  const stats = new Map<string, { tp: number; fp: number; fn: number }>()
  const stat = (rule: string) => {
    let s = stats.get(rule)
    if (!s) stats.set(rule, (s = { tp: 0, fp: 0, fn: 0 }))
    return s
  }
  const misses: string[] = []
  let skipped = 0

  lines.forEach((line, n) => {
    const { text, expect: all } = parseCase(line, n + 1)
    const expect = all.filter((e) => MEASURED_RULES.has(e.rule))
    skipped += all.length - expect.length
    const found = linter.lint(text)
    const unmatched = [...found]
    for (const e of expect) {
      const k = unmatched.findIndex(
        (f) =>
          f.rule === e.rule &&
          f.text === e.text &&
          (e.replacement === undefined || f.replacement === e.replacement)
      )
      if (k >= 0) {
        stat(e.rule).tp += 1
        unmatched.splice(k, 1)
      } else {
        stat(e.rule).fn += 1
        misses.push(
          `  line ${n + 1}: missed ${e.rule} «${e.text}»${e.replacement ? ` → «${e.replacement}»` : ''} in: ${text}`
        )
      }
    }
    for (const f of unmatched) {
      stat(f.rule).fp += 1
      misses.push(
        `  line ${n + 1}: unexpected ${f.rule} «${f.text}»${f.replacement ? ` → «${f.replacement}»` : ''} in: ${text}`
      )
    }
  })

  const pct = (a: number, b: number) => (b === 0 ? '   —  ' : `${((100 * a) / b).toFixed(1).padStart(5)}%`)
  console.log(`${name}: ${lines.length} cases`)
  console.log(
    `Skipped ${skipped} expectation(s) of rules this package no longer emits: they belong to rules now covered by LanguageTool.\n`
  )
  console.log('rule                          TP  FP  FN  precision  recall')
  for (const [rule, s] of [...stats].sort(([a], [b]) => a.localeCompare(b))) {
    console.log(
      `${rule.padEnd(28)} ${String(s.tp).padStart(3)} ${String(s.fp).padStart(3)} ${String(s.fn).padStart(3)}  ${pct(s.tp, s.tp + s.fp)}    ${pct(s.tp, s.tp + s.fn)}`
    )
  }
  if (misses.length > 0) {
    console.log(`\n${misses.length} mismatch(es):\n${misses.join('\n')}`)
    process.exitCode = 1
  }
}

/** Measures the committed corpus, then the private one when STYLISTIC_PRIVATE_CORPUS names it. */
export function corpusReports(): void {
  corpusReport('corpus/gold.jsonl', readFileSync(new URL('../corpus/gold.jsonl', import.meta.url), 'utf8'))
  const privateCorpus = process.env['STYLISTIC_PRIVATE_CORPUS']
  if (privateCorpus) {
    console.log('')
    corpusReport(privateCorpus, readFileSync(privateCorpus, 'utf8'))
  }
}

corpusReports()
