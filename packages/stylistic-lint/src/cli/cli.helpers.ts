import { createLinter } from '../linter/index.js'
import type { LinterOptions } from '../linter/index.js'
import { FAMILIES, OUTPUT_FORMATS, USAGE } from './cli.constants.js'
import type { CliFinding, CliIO, CliValues, LineColumn, OutputFormat } from './cli.types.js'

/** Returns a function from UTF-16 offset to line and column, for any number of lookups on one text. */
export function lineColumn(text: string): (offset: number) => LineColumn {
  const starts = [0]
  for (let i = 0; i < text.length; i += 1) if (text.charCodeAt(i) === 10) starts.push(i + 1)
  return (offset) => {
    let lo = 0
    let hi = starts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (starts[mid]! <= offset) lo = mid
      else hi = mid - 1
    }
    return { line: lo + 1, column: offset - starts[lo]! + 1 }
  }
}

/** One word per line; blank lines and lines starting with `#` are ignored. */
export function parseWordList(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
}

/** Renders findings in the chosen format; `source` names the input in the text format. */
function render(findings: readonly CliFinding[], format: OutputFormat, source: string): string {
  if (format === 'json') return `${JSON.stringify({ version: 1, findings }, null, 2)}\n`
  if (format === 'ndjson') return findings.map((f) => `${JSON.stringify(f)}\n`).join('')
  return findings
    .map((f) => {
      const fix =
        f.replacement !== undefined
          ? ` → «${f.replacement}»`
          : f.suggestions !== undefined
            ? ` (¿${f.suggestions.map((s) => `«${s}»`).join(', ')}?)`
            : ''
      return `${source}:${f.line}:${f.column}  ${f.severity.padEnd(6)} ${f.rule}  «${f.text}»${fix}  ${f.message}\n`
    })
    .join('')
}

/** Writes `message` and the usage to standard error, and returns the usage-error exit code. */
export function usageError(io: CliIO, message: string): number {
  io.stderr(`${message}\n\n${USAGE}`)
  return 2
}

/** Why the options cannot run, in the writer's words, or `undefined` when they can. */
export function invalidOption(values: CliValues): string | undefined {
  if (!OUTPUT_FORMATS.includes(values.format ?? '')) return `Formato desconocido: ${values.format}`
  if (values.only !== undefined && !(values.only in FAMILIES))
    return `--only acepta ortografia o estilo, no ${values.only}`
  if (values.names !== 'report' && values.names !== 'skip')
    return `--names acepta report o skip, no ${values.names}`
  const echoWindow = values['echo-window'] === undefined ? 1 : Number(values['echo-window'])
  if (!Number.isInteger(echoWindow) || echoWindow < 1) return '--echo-window debe ser un entero positivo'
  return undefined
}

/** The linter's options from valid CLI options; reads the word lists they name. */
function linterOptions(values: CliValues, io: CliIO): LinterOptions {
  const options: LinterOptions = { names: values.names === 'skip' ? 'skip' : 'report' }
  if (values['user-words']) options.userWords = parseWordList(io.readFile(values['user-words']))
  if (values['never-mark']) options.neverMark = parseWordList(io.readFile(values['never-mark']))
  if (values.only !== undefined) options.layers = FAMILIES[values.only]!
  if (values['echo-window'] !== undefined) options.echoWindow = Number(values['echo-window'])
  return options
}

/**
 * Lints `file` (standard input when absent or `-`) with valid options, prints the findings and
 * returns the exit code: 0 none, 1 some, 2 when the input or a word list cannot be read.
 */
export function checkText(file: string | undefined, values: CliValues, io: CliIO): number {
  let text: string
  let options: LinterOptions
  try {
    text = file === undefined || file === '-' ? io.readStdin() : io.readFile(file)
    options = linterOptions(values, io)
  } catch (error) {
    io.stderr(`No se pudo leer la entrada: ${(error as Error).message}\n`)
    return 2
  }
  const at = lineColumn(text)
  const findings = createLinter(options)
    .lint(text)
    .map((finding) => ({ ...finding, ...at(finding.start) }))
  io.stdout(render(findings, values.format as OutputFormat, file ?? '<stdin>'))
  return findings.length > 0 ? 1 : 0
}
