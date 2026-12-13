import { describe, expect, it } from 'vitest'
import type { StaticChecker, StaticFinding } from '../../ports/static-checker'
import type { StaticChecks } from '../static-findings'
import { STYLISTIC_AGENT_INSTRUCTIONS } from '../prompts/stylistic-agent.prompt'
import { setup } from '../../adapters/openworkflow/__tests__/analysis-workflow-harness'

/** The part every test here analyzes. */
const TEXT = 'Ayer fuistes al mercado.'

describe('static-check step', () => {
  describe('static-check step', () => {
    /** A finding at the first occurrence of `word` in the part. */
    const finding = (word: string, source: StaticFinding['source'], rule: string): StaticFinding => ({
      rule,
      source,
      category: source === 'languagetool' ? 'ortografia' : 'estilo',
      start: TEXT.indexOf(word),
      end: TEXT.indexOf(word) + word.length,
      text: word,
      replacements: [],
      message: 'm'
    })
    const checker = (findings: StaticFinding[]): StaticChecker => ({ check: async () => findings })
    const checks = (echoes: boolean, languageTool: StaticFinding[], echo: StaticFinding[]): StaticChecks => ({
      languageTool: checker(languageTool),
      echoes: checker(echo),
      groups: async () => ({ echoes })
    })

    it('runs after load-profile and before the preference pass, and records the findings', async () => {
      const recorded: unknown[] = []
      const { run, steps, step } = setup({
        staticChecks: checks(false, [finding('fuistes', 'languagetool', 'X')], [])
      })
      const original = step.run
      step.run = async (name, fn) => {
        const value = await original(name, fn)
        if (name === 'static-check') recorded.push(value)
        return value
      }

      await run([{ id: '0', parts: [TEXT] }])

      expect(steps.slice(0, 4)).toEqual([
        'start',
        'load-profile',
        'static-check',
        'preference-guided-correction'
      ])
      expect(recorded).toEqual([[expect.objectContaining({ id: 's1', rule: 'X', text: 'fuistes' })]])
    })

    it.each([
      [false, ['LT']],
      [true, ['LT', 'STYLE_ECHO']]
    ])('with the echoes group %s it records %j', async (on, rules) => {
      const seen: string[][] = []
      const { run, step } = setup({
        staticChecks: checks(
          on,
          [finding('fuistes', 'languagetool', 'LT')],
          [finding('mercado', 'stylistic-lint', 'STYLE_ECHO')]
        )
      })
      const original = step.run
      step.run = async (name, fn) => {
        const value = await original(name, fn)
        if (name === 'static-check') seen.push((value as { rule: string }[]).map((f) => f.rule))
        return value
      }

      await run([{ id: '0', parts: [TEXT] }])

      expect(seen).toEqual([rules])
    })

    it('reuses the recorded findings on replay without checking again', async () => {
      const stored = [{ ...finding('fuistes', 'languagetool', 'OLD'), id: 's1' }]
      const failing: StaticChecker = {
        check: async () => {
          throw new Error('must not run')
        }
      }
      const { run } = setup({
        replayed: { 'static-check': stored },
        staticChecks: { languageTool: failing, echoes: failing, groups: async () => ({ echoes: true }) }
      })

      const analysis = await run([{ id: '0', parts: [TEXT] }])

      expect(analysis?.status).toBe('completed')
    })

    it('analyzes and saves as before when LanguageTool is unavailable', async () => {
      const { run } = setup({ staticChecks: checks(false, [], []) })

      const analysis = await run([{ id: '0', parts: [TEXT] }])

      expect(analysis?.status).toBe('completed')
      expect(analysis?.chunks[0]?.suggestions).toHaveLength(2)
    })

    it('replays a run stored before the step existed: the step runs fresh and the old outputs stand', async () => {
      const { run, calls, steps } = setup({
        staticChecks: checks(false, [finding('fuistes', 'languagetool', 'X')], []),
        replayed: { 'correct-text': { suggestions: [], cleanPatterns: ['tildes'] } }
      })

      const analysis = await run([{ id: '0', parts: [TEXT] }])

      expect(analysis?.status).toBe('completed')
      expect(steps).toContain('static-check')
      expect(calls.some((c) => c.system === STYLISTIC_AGENT_INSTRUCTIONS)).toBe(false)
    })
  })
})
