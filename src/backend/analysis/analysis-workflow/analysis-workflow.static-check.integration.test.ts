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
      groups: async () => ({ spelling: true, styleHabits: echoes, overusedPhrases: false })
    })

    it('reports the Quick checks pass while the checks run', async () => {
      let during: unknown
      const { run, analyses } = setup({
        staticChecks: {
          languageTool: {
            check: async () => {
              during = analyses.get('a1')?.progress
              return []
            }
          },
          echoes: checker([]),
          groups: async () => ({ spelling: true, styleHabits: false, overusedPhrases: false })
        }
      })

      await run([{ id: '0', parts: [TEXT] }])

      expect(during).toEqual({ pass: 'static-check', section: 'checking' })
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
        staticChecks: {
          languageTool: failing,
          echoes: failing,
          groups: async () => ({ spelling: true, styleHabits: true, overusedPhrases: false })
        }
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
    describe('findings reaching the model', () => {
      const withReplacement = {
        ...finding('fuistes', 'languagetool', 'LT'),
        replacements: ['fuiste'],
        message: 'Concordancia.'
      }
      const answer = (extra: object) => () => ({
        suggestions: [],
        cleanPatterns: [],
        conventions: [],
        ...extra
      })

      it('puts the findings in the correction prompt only, and a pass-through comes out as a saved suggestion', async () => {
        const { run, calls } = setup({
          staticChecks: checks(false, [withReplacement], []),
          answer: answer({ passThrough: ['s1'] })
        })

        const analysis = await run([{ id: '0', parts: [TEXT] }])

        const prompts = calls.map((c) => c.prompt)
        expect(prompts.filter((p) => p.includes('<hallazgos-estaticos>'))).toHaveLength(1)
        expect(analysis?.chunks[0]?.suggestions).toEqual([
          expect.objectContaining({
            type: 'track-change',
            anchor: 'fuistes',
            suggestedText: 'fuiste',
            justification: 'Concordancia.',
            category: 'ortografia',
            severity: 'medium'
          })
        ])
      })

      it('applies nothing for a finding the model discards', async () => {
        const { run } = setup({
          staticChecks: checks(false, [withReplacement], []),
          answer: answer({ discarded: [{ id: 's1', reason: 'r' }] })
        })
        expect((await run([{ id: '0', parts: [TEXT] }]))?.chunks[0]?.suggestions).toEqual([])
      })

      it('skips a passed finding without a replacement and an unknown id', async () => {
        const { run } = setup({
          staticChecks: checks(false, [{ ...withReplacement, replacements: [] }], []),
          answer: answer({ passThrough: ['s1', 's9'] })
        })
        expect((await run([{ id: '0', parts: [TEXT] }]))?.chunks[0]?.suggestions).toEqual([])
      })

      it('keeps the model suggestion when a passed finding overlaps it', async () => {
        const model = {
          type: 'track-change',
          context: TEXT,
          anchor: 'Ayer fuistes',
          suggestedText: 'Ayer fuiste',
          justification: 'j',
          category: 'gramatica',
          severity: 'high',
          covers: ['s1']
        }
        const { run } = setup({
          staticChecks: checks(false, [withReplacement], []),
          answer: answer({ suggestions: [model], passThrough: ['s1'] })
        })

        const suggestions = (await run([{ id: '0', parts: [TEXT] }]))?.chunks[0]?.suggestions

        expect(suggestions).toEqual([expect.objectContaining({ anchor: 'Ayer fuistes' })])
        expect(suggestions?.[0]).not.toHaveProperty('covers')
      })

      it('replays a correction stored before findings existed without adding suggestions', async () => {
        const { run } = setup({
          staticChecks: checks(false, [withReplacement], []),
          replayed: { 'correct-text': { suggestions: [], cleanPatterns: [], conventions: [] } }
        })

        expect((await run([{ id: '0', parts: [TEXT] }]))?.chunks[0]?.suggestions).toEqual([])
      })
    })
  })
})
