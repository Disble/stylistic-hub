import { describe, expect, it } from 'vitest'
import type { LibraryComponent } from '../../shared/bridge'
import { errorMessage, isWordModule } from './hub-state'

/** The module `id` as the Library lists it before any catalog check: nothing says which Word it works with. */
function moduleOf(id: string, extra: Partial<LibraryComponent> = {}): LibraryComponent {
  return {
    id,
    kind: 'module',
    installed: '1.0.0',
    requested: false,
    channel: 'stable',
    available: null,
    offers: { stable: null, beta: null },
    history: [],
    ...extra
  }
}

describe('isWordModule', () => {
  it.each(['stylistic-word-addin', 'stylistic-word-addin-legacy'])(
    'recognizes %s by its id, without a catalog',
    (id) => {
      expect(isWordModule(moduleOf(id))).toBe(true)
      expect(isWordModule(moduleOf(id, { installed: null, requested: true }))).toBe(true)
    }
  )

  it('recognizes any other Word module by the Word it says it works with', () => {
    expect(isWordModule(moduleOf('stylistic-word-addin-next', { worksWith: 'Word 2030 or later' }))).toBe(
      true
    )
  })

  it('takes no other module for a Word one', () => {
    expect(isWordModule(moduleOf('stylistic-obsidian'))).toBe(false)
    expect(isWordModule(moduleOf('stylistic-word-addin-next'))).toBe(false)
  })
})

describe('errorMessage', () => {
  it('drops the prefix Electron adds to an error thrown by the main process', () => {
    const raised = new Error(
      "Error invoking remote method 'hub:profiles:save': Error: The hub server could not be reached (ECONNREFUSED)."
    )

    expect(errorMessage(raised)).toBe('The hub server could not be reached (ECONNREFUSED).')
  })

  it('leaves any other message as it is', () => {
    expect(errorMessage(new Error('Pi did not answer.'))).toBe('Pi did not answer.')
    expect(errorMessage('plain text')).toBe('plain text')
    expect(errorMessage(new Error("Error invoking remote method 'x': custom"))).toBe(
      "Error invoking remote method 'x': custom"
    )
  })
})
