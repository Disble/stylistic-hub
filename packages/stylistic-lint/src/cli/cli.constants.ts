import type { Layer } from '../finding/index.js'

/** The version the CLI prints; bump it with `package.json` when the behaviour the hub sees changes. */
export const VERSION = '0.1.0'

/** The layers behind each `--only` family. */
export const FAMILIES: Record<string, readonly Layer[]> = {
  ortografia: ['lexical', 'context'],
  estilo: ['style']
}

/** The options of `stylistic-lint check`, for `node:util` `parseArgs`. */
export const CLI_OPTIONS = {
  format: { type: 'string', default: 'json' },
  only: { type: 'string' },
  'user-words': { type: 'string' },
  'never-mark': { type: 'string' },
  names: { type: 'string', default: 'report' },
  'echo-window': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' }
} as const

/** The values `--format` accepts. */
export const OUTPUT_FORMATS: readonly string[] = ['json', 'ndjson', 'text']

/** The help text, also printed after a usage error. */
export const USAGE = `Uso: stylistic-lint check [archivo] [opciones]

Lee el texto del archivo o, sin archivo, de la entrada estándar, y escribe los hallazgos.

Opciones:
  --format json|ndjson|text   Formato de salida (por defecto json)
  --only ortografia|estilo    Solo ortografía (diccionario y contexto) o solo estilo
  --user-words <archivo>      Palabras aceptadas, una por línea
  --never-mark <archivo>      Palabras que nunca cuentan como eco, una por línea
  --names report|skip         Nombres propios desconocidos (por defecto report)
  --echo-window <n>           Ventana de ecos en palabras de contenido (por defecto 30)
  -h, --help                  Esta ayuda
  -v, --version               Versión

Offsets: start/end son unidades UTF-16 (los índices de String.prototype.slice en JavaScript).
Salida: 0 sin hallazgos, 1 con hallazgos, 2 error de uso o de lectura.
`
