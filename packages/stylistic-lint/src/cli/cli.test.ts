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
    const t = io('Hola.\nEl silencio y otro silencio.')
    expect(runCli(['check'], t.handle)).toBe(1)
    const { version, findings } = JSON.parse(t.out())
    expect(version).toBe(1)
    expect(findings[0]).toMatchObject({ rule: 'STYLE_ECHO', line: 2, column: 20, start: 25, end: 33 })
  })

  it('exits 0 with no findings', () => {
    const t = io('Todo está bien.')
    expect(runCli(['check'], t.handle)).toBe(0)
    expect(JSON.parse(t.out()).findings).toEqual([])
  })

  it('reads a file and a never-mark list and prints NDJSON', () => {
    const t = io('', {
      'cap.txt': 'El camino era largo; el camino esperaba. Un silencio y otro silencio.',
      'nunca.txt': '# leitmotiv\ncamino\n'
    })
    expect(runCli(['check', 'cap.txt', '--format', 'ndjson', '--never-mark', 'nunca.txt'], t.handle)).toBe(1)
    const lines = t
      .out()
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
    expect(lines.map((f) => f.text)).toEqual(['silencio'])
  })

  it('takes the echo window from --echo-window', () => {
    const text = 'camino piedra lluvia tierra cielo nube monte valle caminos'
    expect(runCli(['check', '--echo-window', '3'], io(text).handle)).toBe(0)
    expect(runCli(['check', '--echo-window', '30'], io(text).handle)).toBe(1)
  })

  it('prints a text report', () => {
    const t = io('El silencio y otro silencio.')
    runCli(['check', '--format', 'text'], t.handle)
    expect(t.out()).toContain('<stdin>:1:20')
    expect(t.out()).toContain('STYLE_ECHO  «silencio»  Eco léxico')
  })

  it('exits 2 on bad usage or unreadable input', () => {
    expect(runCli([], io('').handle)).toBe(2)
    expect(runCli(['check', '--format', 'xml'], io('').handle)).toBe(2)
    expect(runCli(['check', '--echo-window', '0'], io('').handle)).toBe(2)
    for (const retired of ['--only', '--user-words', '--names'])
      expect(runCli(['check', retired, 'x'], io('').handle)).toBe(2)
    expect(runCli(['check', '--nope'], io('').handle)).toBe(2)
    expect(runCli(['check', 'missing.txt'], io('').handle)).toBe(2)
  })

  it('prints help and version', () => {
    const help = io('')
    expect(runCli(['--help'], help.handle)).toBe(0)
    expect(help.out()).toContain('Uso: stylistic-lint check')
    expect(help.out()).not.toContain('--only')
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
