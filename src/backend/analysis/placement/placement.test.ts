import { describe, expect, it } from 'vitest'
import type { WorkflowSuggestion } from '../schemas'
import { placeable } from './placement'

/** A comment on `anchor` inside `context`, or any other shape through `extra`. */
function suggestion(
  context: string,
  anchor: string,
  extra: Partial<WorkflowSuggestion> = {}
): WorkflowSuggestion {
  return {
    context,
    anchor,
    justification: 'j',
    category: 'estilo',
    severity: 'low',
    type: 'comment-only',
    ...extra
  } as WorkflowSuggestion
}

/** A replacement of `anchor` inside `context` by `suggestedText`. */
function change(context: string, anchor: string, suggestedText: string): WorkflowSuggestion {
  return suggestion(context, anchor, { type: 'track-change', suggestedText })
}

describe('placeable', () => {
  it('keeps a suggestion whose context and anchor each appear once', () => {
    const ok = suggestion('ni persona mayores que', 'persona mayores')

    expect(placeable('Y no había ni persona mayores que él.', [ok])).toEqual({
      suggestions: [ok],
      dropped: 0
    })
  })

  it('drops and counts suggestions whose anchor the add-in could not find in their context', () => {
    const ok = suggestion('fue atrapada', 'atrapada')
    const lost = suggestion('fue atrapada', 'capturada')
    const empty = suggestion('fue atrapada', '')

    expect(placeable('La niña fue atrapada.', [lost, ok, empty])).toEqual({ suggestions: [ok], dropped: 2 })
  })

  it('drops and counts what the add-in rejects: a blank anchor, context or justification', () => {
    const text = 'palabra  suelta. La niña fue atrapada.'
    const ok = suggestion('palabra  suelta', 'palabra')
    const blankAnchor = suggestion('palabra  suelta', '  ', { type: 'track-change', suggestedText: ' ' })
    const blankJustification = suggestion('fue atrapada', 'atrapada', { justification: ' ' })
    const blankContext = suggestion(' ', ' ')

    expect(placeable(text, [blankAnchor, ok, blankJustification, blankContext])).toEqual({
      suggestions: [ok],
      dropped: 3
    })
  })

  it('drops a suggestion whose context is not in the text', () => {
    expect(placeable('La niña fue atrapada.', [suggestion('fue capturada', 'fue')])).toEqual({
      suggestions: [],
      dropped: 1
    })
  })

  it('drops a suggestion whose context appears more than once in the text', () => {
    const text = 'Le dijo que sí y otra vez dijo que sí.'

    expect(placeable(text, [suggestion('dijo que sí', 'sí')])).toEqual({ suggestions: [], dropped: 1 })
  })

  it('counts overlapping occurrences of a context as more than one', () => {
    expect(placeable('aaa', [suggestion('aa', 'a')])).toEqual({ suggestions: [], dropped: 1 })
  })

  it('drops a suggestion whose anchor appears more than once in its context', () => {
    const text = 'Era la casa de la familia.'

    expect(placeable(text, [suggestion('la casa de la familia', 'la')])).toEqual({
      suggestions: [],
      dropped: 1
    })
  })

  it('finds a context that differs from the text only in whitespace', () => {
    const ok = suggestion('la respuesta de eso', 'de eso')

    expect(placeable('Era la  respuesta\tde eso.', [ok])).toEqual({ suggestions: [ok], dropped: 0 })
  })

  it('drops a replacement that would add a line break', () => {
    const text = 'Uno dos tres cuatro.'
    const newline = change('Uno dos', 'dos', 'dos\n')
    const carriageReturn = change('tres cuatro', 'tres', 'tres\r')

    expect(placeable(text, [newline, carriageReturn])).toEqual({ suggestions: [], dropped: 2 })
  })

  it('drops a suggestion whose anchor crosses the end of a paragraph', () => {
    const text = 'Fin del primero.\n\nInicio del segundo.'

    expect(placeable(text, [suggestion('primero.\n\nInicio', 'primero.\n\nInicio')])).toEqual({
      suggestions: [],
      dropped: 1
    })
  })

  it('keeps the first of two suggestions over the same text and drops the later', () => {
    const text = 'Esa era la respuesta de eso —hizo una pausa.'
    const first = change('la respuesta de eso', 'de eso', 'a eso')
    const later = change('eso —hizo una', 'eso —hizo', 'eso. —Hizo')

    expect(placeable(text, [first, later])).toEqual({ suggestions: [first], dropped: 1 })
  })

  it('lets a comment take its text too, so a later change over it is dropped', () => {
    const text = 'La oscuridad lo envolvió como un manto negro.'
    const comment = suggestion('envolvió como un manto negro', 'como un manto negro')
    const later = change('un manto negro', 'manto negro', 'manto oscuro')

    expect(placeable(text, [comment, later])).toEqual({ suggestions: [comment], dropped: 1 })
  })

  it('drops the same suggestion returned twice', () => {
    const text = 'Se levantó rápido, yendo hacia la puerta.'
    const twice = change('rápido, yendo hacia', ', yendo', ' y fue')

    expect(placeable(text, [twice, { ...twice }])).toEqual({ suggestions: [twice], dropped: 1 })
  })

  it('keeps suggestions whose text only touches', () => {
    const text = 'El resultado final evidente.'
    const left = change('resultado final evidente', 'resultado final', 'resultado')
    const right = change('final evidente', ' evidente', '')

    expect(placeable(text, [left, right])).toEqual({ suggestions: [left, right], dropped: 0 })
  })

  it('lets a dropped suggestion block nothing', () => {
    const text = 'Le dijo que sí. Luego dijo que sí, claro.'
    const ambiguous = suggestion('dijo que sí', 'que sí')
    const ok = change('dijo que sí, claro', 'sí, claro', 'sí. Claro')

    expect(placeable(text, [ambiguous, ok])).toEqual({ suggestions: [ok], dropped: 1 })
  })
})
