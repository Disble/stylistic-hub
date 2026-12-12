import { describe, expect, it } from 'vitest'
import { FEEDBACK_AGENT_SKILL } from '../../../feedback/prompts/feedback-agent.skill'
import { PROFILE_AGENT_SKILL } from '../profile-agent.skill'
import { STYLISTIC_AGENT_INSTRUCTIONS } from './stylistic-agent.prompt.constants'

describe('agent instructions', () => {
  // The model imitates the prose of its instructions, and dash asides read as machine-written.
  it.each([
    ['stylistic agent', STYLISTIC_AGENT_INSTRUCTIONS],
    ['feedback agent', FEEDBACK_AGENT_SKILL],
    ['profile agent', PROFILE_AGENT_SKILL]
  ])('the %s writes no aside between em dashes', (_, text) => {
    expect(text).not.toContain('—')
  })

  it("teaches the inciso test in Bustos's own words", () => {
    expect(STYLISTIC_AGENT_INSTRUCTIONS).toContain(
      '«También puedes aplicar una prueba para reconocer un inciso: elimínalo. Los incisos son siempre añadidos. Por eso mismo, resultan prescindibles.»'
    )
    expect(STYLISTIC_AGENT_INSTRUCTIONS).not.toContain('si la frase se sostiene, era un inciso')
  })

  it('has the corrector keep the profile conventions and report the ones it observes', () => {
    expect(STYLISTIC_AGENT_INSTRUCTIONS).toContain('## CONVENCIONES')
    expect(STYLISTIC_AGENT_INSTRUCTIONS).toContain('Reporta en conventions')
    expect(STYLISTIC_AGENT_INSTRUCTIONS).toContain('Un error que se repite va a suggestions')
  })

  it.each([
    ['profile agent', PROFILE_AGENT_SKILL],
    ['feedback agent', FEEDBACK_AGENT_SKILL]
  ])('the %s knows the conventions section and that criteria prevail over it', (_, text) => {
    expect(text).toContain('## CONVENCIONES')
    expect(text).toMatch(/criterio[^.]*prevalece|prevalece el criterio/i)
  })
})
