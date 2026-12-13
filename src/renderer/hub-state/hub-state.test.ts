import { describe, expect, it } from 'vitest'
import { errorMessage } from './hub-state'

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
