// Throughput on a synthetic manuscript, cut the way the hub cuts it (parts of up to 12,000
// characters at paragraph ends). `bun run bench [characters]` (default 1,200,000: a whole novel).
// Words are the distinct words of the gold corpus, drawn by a Zipf distribution, so the number of
// distinct forms is realistic; the number of findings is not (random text repeats a lot).
import { readFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { createLinter } from '../src/index.js'
import { tokenize } from '../src/tokenize/index.js'

/** Lints a synthetic manuscript of `target` characters part by part and prints the timings. */
export function bench(target: number): void {
  let seed = 42
  const random = () => {
    // Wraps to 32 bits as `| 0` did; every later step converts to a 32-bit integer anyway.
    seed = (seed + 0x6d2b79f5) % 0x100000000
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const gold = readFileSync(new URL('../corpus/gold.jsonl', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => (JSON.parse(line) as { text: string }).text)
  const vocabulary = [...new Set(gold.flatMap((text) => tokenize(text).map((token) => token.norm)))].filter(
    (word) => /^\p{Ll}+$/u.test(word)
  )
  for (let i = vocabulary.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[vocabulary[i], vocabulary[j]] = [vocabulary[j]!, vocabulary[i]!]
  }
  const N = vocabulary.length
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
        words.push(pick())
      }
      words[0] = words[0]!.charAt(0).toUpperCase() + words[0]!.slice(1)
      sentences.push(`${words.join(' ')}.`)
    }
    text += `${sentences.join(' ')}\n`
  }

  const paragraphs = text.split(/(?<=\n)/)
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

  const linter = createLinter()
  const t0 = performance.now()
  let slowest = 0
  let findings = 0
  for (const part of parts) {
    const s = performance.now()
    findings += linter.lint(part).length
    slowest = Math.max(slowest, performance.now() - s)
  }
  const elapsed = performance.now() - t0
  console.log(`${text.length} characters in ${parts.length} parts`)
  console.log(
    `lint: ${elapsed.toFixed(0)} ms total, ${(elapsed / parts.length).toFixed(1)} ms per part on average, slowest part ${slowest.toFixed(1)} ms`
  )
  console.log(`findings: ${findings}; heap ${(process.memoryUsage().heapUsed / 1e6).toFixed(0)} MB`)
}

bench(Number(process.argv[2] ?? 1_200_000))
