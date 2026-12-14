import { describe, expect, it } from 'vitest'
import { createEchoChecker } from './stylistic-lint'

/** A sentence that repeats «cuidadosamente» and ends two adverbs in -mente close together. */
const TEXT = 'Caminaba lentamente y hablaba tranquilamente con la gente del pueblo.'

describe('createEchoChecker', () => {
  it('returns the library findings as static findings in the estilo category', async () => {
    const findings = await createEchoChecker().check(TEXT)

    expect(findings).toEqual([
      expect.objectContaining({
        rule: 'STYLE_CACOPHONY',
        source: 'stylistic-lint',
        category: 'estilo',
        replacements: []
      })
    ])
    const [finding] = findings
    expect(finding?.message).not.toBe('')
    expect(TEXT.slice(finding?.start, finding?.end)).toBe(finding?.text)
  })

  it('finds an echo of a content word with exact UTF-16 offsets after an emoji', async () => {
    const text = '😀 La montaña era alta; la montaña no se movía; la montaña seguía allí.'

    const findings = await createEchoChecker().check(text)

    const echoes = findings.filter((finding) => finding.rule === 'STYLE_ECHO')
    expect(echoes.length).toBeGreaterThan(0)
    for (const echo of echoes) expect(text.slice(echo.start, echo.end)).toBe(echo.text)
  })

  it('answers nothing for a text without findings', async () => {
    expect(await createEchoChecker().check('Hola.')).toEqual([])
  })
})
