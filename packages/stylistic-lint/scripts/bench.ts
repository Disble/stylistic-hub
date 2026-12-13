// Throughput on a synthetic manuscript, cut the way the hub cuts it (parts of up to 12,000
// characters at paragraph ends). `bun run bench [characters]` (default 1,200,000: a whole novel).
// Words are drawn from the dictionary by a Zipf distribution, with 0.4% transposition typos, so the
// number of distinct forms is realistic; the number of findings is not (random text repeats a lot).
import { performance } from 'node:perf_hooks'
import { createLinter, loadSpanishDictionary } from '../src/index.js'
import { ES_EC_DIC } from '../src/dictionary/es-ec.generated.js'

/** Lints a synthetic manuscript of `target` characters part by part and prints the timings. */
export function bench(target: number): void {
  let seed = 42
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const vocabulary = ES_EC_DIC.split('\n')
    .slice(1)
    .map((line) => line.split('/')[0]!)
    .filter((word) => /^\p{Ll}+$/u.test(word))
  for (let i = vocabulary.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[vocabulary[i], vocabulary[j]] = [vocabulary[j]!, vocabulary[i]!]
  }
  const N = 40_000
  const cumulative: number[] = []
  let total = 0
  for (let r = 1; r <= N; r += 1) cumulative.push((total += 1 / r))
  const pick = () => {
    const x = random() * total
    let lo = 0
    let hi = N - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (cumulative[mid]! < x) lo = mid + 1
      else hi = mid
    }
    return vocabulary[lo]!
  }

  let text = ''
  while (text.length < target) {
    const sentences: string[] = []
    for (let s = 0, n = 2 + Math.floor(random() * 5); s < n; s += 1) {
      const words: string[] = []
      for (let k = 0, m = 8 + Math.floor(random() * 18); k < m; k += 1) {
        let w = pick()
        if (random() < 0.004 && w.length > 4) w = w.slice(0, 2) + w[3] + w[2] + w.slice(4)
        words.push(w)
      }
      words[0] = words[0]!.charAt(0).toUpperCase() + words[0]!.slice(1)
      sentences.push(`${words.join(' ')}.`)
    }
    text += `${sentences.join(' ')}\n`
  }

  const paragraphs = text.match(/[^\n]*\n|[^\n]+$/g) ?? [text]
  const parts: string[] = []
  let current = ''
  for (const p of paragraphs) {
    if (current && current.length + p.length > 12_000) {
      parts.push(current)
      current = ''
    }
    current += p
  }
  parts.push(current)

  let t0 = performance.now()
  const engine = loadSpanishDictionary()
  const load = performance.now() - t0
  const linter = createLinter({ engine })
  t0 = performance.now()
  let slowest = 0
  let findings = 0
  for (const part of parts) {
    const s = performance.now()
    findings += linter.lint(part).length
    slowest = Math.max(slowest, performance.now() - s)
  }
  const elapsed = performance.now() - t0
  console.log(`${text.length} characters in ${parts.length} parts`)
  console.log(`dictionary load: ${load.toFixed(0)} ms (once per process)`)
  console.log(
    `lint: ${elapsed.toFixed(0)} ms total, ${(elapsed / parts.length).toFixed(1)} ms per part on average, slowest part ${slowest.toFixed(1)} ms`
  )
  console.log(`findings: ${findings}; heap ${(process.memoryUsage().heapUsed / 1e6).toFixed(0)} MB`)
}

bench(Number(process.argv[2] ?? 1_200_000))
