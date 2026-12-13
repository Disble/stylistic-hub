import { describe, expect, it } from 'vitest'
import { runCli } from './cli.js'
import type { CliIO } from './cli.types.js'
import { lineColumn, parseWordList } from './cli.helpers.js'

/** A fake CLI input and output over `stdin` and in-memory `files`, recording what the CLI writes. */
function io(stdin: string, files: Record<string, string> = {}) {
  const out: string[] = []
  const err: string[] = []
  const handle: CliIO = {
    readStdin: () => stdin,
    readFile: (path) => {
      const content = files[path]
      if (content === undefined) throw new Error(`ENOENT: ${path}`)
      return content
    },
    stdout: (text) => void out.push(text),
    stderr: (text) => void err.push(text)
  }
  return { handle, out: () => out.join(''), err: () => err.join('') }
}

describe('runCli', () => {
  it('reads stdin and prints JSON with line and column; exit 1 with findings', () => {
    const t = io('Hola.\nYa lo he echo.')
    expect(runCli(['check'], t.handle)).toBe(1)
    const { version, findings } = JSON.parse(t.out())
    expect(version).toBe(1)
    expect(findings[0]).toMatchObject({ rule: 'ES_HECHO_AUX', line: 2, column: 10, start: 15, end: 19 })
  })

  it('exits 0 with no findings', () => {
    const t = io('Todo está bien.')
    expect(runCli(['check'], t.handle)).toBe(0)
    expect(JSON.parse(t.out()).findings).toEqual([])
  })

  it('reads a file, a word list and prints NDJSON', () => {
    const t = io('', { 'cap.txt': 'Llegó Kirito.\nDespues habló.', 'mis.txt': '# personajes\nKirito\n' })
    expect(runCli(['check', 'cap.txt', '--format', 'ndjson', '--user-words', 'mis.txt'], t.handle)).toBe(1)
    const lines = t
      .out()
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
    expect(lines.map((f) => f.text)).toEqual(['Despues'])
  })

  it('runs one family with --only', () => {
    const t = io('Despues el el perro.')
    runCli(['check', '--only', 'estilo', '--format', 'ndjson'], t.handle)
    expect(
      t
        .out()
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line).rule)
    ).toEqual(['STYLE_DUPLICATE'])
  })

  it('prints a text report', () => {
    const t = io('despues')
    runCli(['check', '--format', 'text'], t.handle)
    expect(t.out()).toContain('<stdin>:1:1')
    expect(t.out()).toContain('→ «después»')
  })

  it('prints suggestions, or no fix, in the text report', () => {
    const t = io('¿Que haces? El silencio y otro silencio.')
    runCli(['check', '--format', 'text'], t.handle)
    const [question, echo] = t.out().trim().split('\n')
    expect(question).toContain('«Que» (¿«Qué»?)')
    expect(echo).toContain('STYLE_ECHO  «silencio»  Eco léxico')
  })

  it('exits 2 on bad usage or unreadable input', () => {
    expect(runCli([], io('').handle)).toBe(2)
    expect(runCli(['check', '--format', 'xml'], io('').handle)).toBe(2)
    expect(runCli(['check', '--only', 'todo'], io('').handle)).toBe(2)
    expect(runCli(['check', '--echo-window', '0'], io('').handle)).toBe(2)
    expect(runCli(['check', '--names', 'maybe'], io('').handle)).toBe(2)
    expect(runCli(['check', '--nope'], io('').handle)).toBe(2)
    expect(runCli(['check', 'missing.txt'], io('').handle)).toBe(2)
  })

  it('prints help and version', () => {
    const help = io('')
    expect(runCli(['--help'], help.handle)).toBe(0)
    expect(help.out()).toContain('Uso: stylistic-lint check')
    const version = io('')
    expect(runCli(['-v'], version.handle)).toBe(0)
    expect(version.out().trim()).toMatch(/^\d+\.\d+\.\d+$/)
  })
})

describe('cli helpers', () => {
  it('maps offsets to 1-based lines and UTF-16 columns', () => {
    const at = lineColumn('ab\ncd\n\nef')
    expect(at(0)).toEqual({ line: 1, column: 1 })
    expect(at(4)).toEqual({ line: 2, column: 2 })
    expect(at(7)).toEqual({ line: 4, column: 1 })
  })

  it('parses word lists', () => {
    expect(parseWordList('# comentario\nKirito\r\n\n  Asuna  \n')).toEqual(['Kirito', 'Asuna'])
  })
})
