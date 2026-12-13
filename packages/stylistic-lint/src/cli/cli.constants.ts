/** The version the CLI prints; bump it with `package.json` when the behaviour the hub sees changes. */
export const VERSION = '0.1.0'

/** The options of `stylistic-lint check`, for `node:util` `parseArgs`. */
export const CLI_OPTIONS = {
  format: { type: 'string', default: 'json' },
  'never-mark': { type: 'string' },
  'echo-window': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  version: { type: 'boolean', short: 'v' }
} as const

/** The values `--format` accepts. */
export const OUTPUT_FORMATS: readonly string[] = ['json', 'ndjson', 'text']

/** The help text, also printed after a usage error. */
export const USAGE = `Uso: stylistic-lint check [archivo] [opciones]

Lee el texto del archivo o, sin archivo, de la entrada estándar, y escribe los hallazgos de estilo
(ecos léxicos y cacofonías). La ortografía y la gramática las revisa LanguageTool, no esta herramienta.

Opciones:
  --format json|ndjson|text   Formato de salida (por defecto json)
  --never-mark <archivo>      Palabras que nunca cuentan como eco, una por línea
  --echo-window <n>           Ventana de ecos en palabras de contenido (por defecto 30)
  -h, --help                  Esta ayuda
  -v, --version               Versión

Offsets: start/end son unidades UTF-16 (los índices de String.prototype.slice en JavaScript).
Salida: 0 sin hallazgos, 1 con hallazgos, 2 error de uso o de lectura.
`
