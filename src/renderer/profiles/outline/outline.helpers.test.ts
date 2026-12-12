import { describe, expect, it } from 'vitest'
import { extractOutline, firstRuleLine, sectionAtLine, spyTarget } from './outline.helpers'

/** A profile shaped like the ones the workflows write. */
const MARKDOWN = `# Perfil estilístico del documento

## PATRONES VIVOS

### Puntuación

- 🔴 Coma de empalme
- 🟡 Vocativos

### Gramática

## CRITERIOS DE INTERVENCIÓN

- No explicitar sujetos
`

describe('extractOutline', () => {
  it('lists the second and third level headings with their line and rule count', () => {
    expect(extractOutline(MARKDOWN)).toMatchObject([
      { heading: 'PATRONES VIVOS', title: 'Patrones vivos', level: 1, line: 2, rules: 0 },
      { heading: 'Puntuación', title: 'Puntuación', level: 2, line: 4, rules: 2 },
      { heading: 'Gramática', title: 'Gramática', level: 2, line: 9, rules: 0 },
      {
        heading: 'CRITERIOS DE INTERVENCIÓN',
        title: 'Criterios de intervención',
        level: 1,
        line: 11,
        rules: 1
      }
    ])
  })

  it('gives each section a distinct id', () => {
    const ids = extractOutline(MARKDOWN).map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps a heading that is not all capitals as written', () => {
    expect(extractOutline('## Léxico y Estilo\n')[0]?.title).toBe('Léxico y Estilo')
  })

  it('has no sections for text without headings', () => {
    expect(extractOutline('just a rule\n')).toEqual([])
  })
})

describe('sectionAtLine', () => {
  const outline = extractOutline(MARKDOWN)

  it('finds the section a line belongs to', () => {
    expect(sectionAtLine(outline, 7)?.heading).toBe('Puntuación')
    expect(sectionAtLine(outline, 13)?.heading).toBe('CRITERIOS DE INTERVENCIÓN')
  })

  it('finds none before the first section', () => {
    expect(sectionAtLine(outline, 0)).toBeUndefined()
  })
})

describe('spyTarget', () => {
  const outline = extractOutline(MARKDOWN)

  it('marks the first subsection while the view is at the top, not the section that holds it', () => {
    expect(spyTarget(outline, 0)?.heading).toBe('Puntuación')
    expect(spyTarget(outline, 2)?.heading).toBe('Puntuación')
  })

  it('marks the deepest heading reached, and a section that has no subsections', () => {
    expect(spyTarget(outline, 7)?.heading).toBe('Puntuación')
    expect(spyTarget(outline, 13)?.heading).toBe('CRITERIOS DE INTERVENCIÓN')
  })

  it('marks nothing in a text without sections', () => {
    expect(spyTarget([], 0)).toBeUndefined()
  })
})

describe('firstRuleLine', () => {
  it('is the first empty line under a third level heading', () => {
    expect(firstRuleLine('# T\n\n## A\n\n### Ortografía\n\n### Gramática\n')).toBe(5)
  })

  it('falls back to the first empty line under a second level heading', () => {
    expect(firstRuleLine('# T\n\n## A\n\n## B\n')).toBe(3)
  })

  it('is undefined when no empty line follows a heading', () => {
    expect(firstRuleLine('## A\n- rule')).toBeUndefined()
    expect(firstRuleLine('')).toBeUndefined()
  })
})
