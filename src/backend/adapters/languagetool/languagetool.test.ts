import { describe, expect, it } from 'vitest'
import { ALLOWLIST, CATEGORY_BY_LT_CATEGORY, CATEGORY_BY_LT_ISSUE_TYPE } from './languagetool.constants'
import { categoryOf } from './languagetool.helpers'
import { createLanguageToolChecker } from './languagetool'

/** Where the test server is. */
const URL = 'http://127.0.0.1:41731'

/** One match of a scripted LanguageTool answer; omitted fields take QUEISMO's. */
interface Match {
  offset: number
  length: number
  rule?: string
  category?: string
  issueType?: string
  replacements?: string[]
  message?: string
}

/** A LanguageTool answer for the given matches. */
function answer(matches: Match[]) {
  return {
    matches: matches.map((m) => ({
      message: m.message ?? 'Mensaje.',
      replacements: (m.replacements ?? []).map((value) => ({ value })),
      offset: m.offset,
      length: m.length,
      rule: {
        id: m.rule ?? 'QUEISMO',
        issueType: m.issueType ?? 'grammar',
        category: { id: m.category ?? 'GRAMMAR' }
      }
    }))
  }
}

/** A checker over a scripted server; `ready` is how many polls of the languages list fail first. */
function setup({
  matches = [] as Match[],
  notReady = 0,
  checkResponse,
  url = URL as string | null
}: {
  matches?: Match[]
  notReady?: number
  checkResponse?: () => Promise<Response>
  url?: string | null
} = {}) {
  const calls: { url: string; body?: URLSearchParams | undefined }[] = []
  const events: string[] = []
  const logs: string[] = []
  let clock = 0
  let polls = 0
  const fetcher = (async (input: string, init?: RequestInit) => {
    calls.push({ url: input, body: init?.body as URLSearchParams | undefined })
    if (input.endsWith('/v2/languages')) {
      events.push('languages')
      polls += 1
      return polls > notReady ? new Response('[]') : new Response('no', { status: 503 })
    }
    events.push('check')
    return checkResponse ? checkResponse() : new Response(JSON.stringify(answer(matches)))
  }) as typeof fetch
  const checker = createLanguageToolChecker({
    access: {
      url: url ?? undefined,
      request: () => {
        events.push('request')
      }
    },
    fetch: fetcher,
    log: (line) => logs.push(line),
    now: () => clock,
    wait: async (ms) => {
      clock += ms
    }
  })
  return { checker, calls, events, logs, clock: () => clock, advance: (ms: number) => (clock += ms) }
}

describe('createLanguageToolChecker', () => {
  it('posts the text as form data with the allowlist and nothing else enabled', async () => {
    const { checker, calls } = setup()

    await checker.check('Pienso de que sí.')

    const post = calls.find((call) => call.url.endsWith('/v2/check'))
    expect(post?.url).toBe(`${URL}/v2/check`)
    expect(Object.fromEntries(post?.body ?? [])).toEqual({
      language: 'es',
      text: 'Pienso de que sí.',
      enabledRules: ALLOWLIST.join(','),
      enabledOnly: 'true'
    })
  })

  it('asks for the server, waits until it lists its languages, and only then checks', async () => {
    const { checker, events, clock } = setup({ notReady: 3 })

    await checker.check('Hola.')

    expect(events).toEqual(['request', 'languages', 'languages', 'languages', 'languages', 'check'])
    expect(clock()).toBe(750)
  })

  it('shares the wait between checks that start together and asks again on each check', async () => {
    const { checker, events } = setup({ notReady: 1 })

    await Promise.all([checker.check('Uno.'), checker.check('Dos.')])
    await checker.check('Tres.')

    expect(events.filter((e) => e === 'languages')).toHaveLength(2)
    expect(events.filter((e) => e === 'request')).toHaveLength(3)
    expect(events.filter((e) => e === 'check')).toHaveLength(3)
  })

  it('maps a match to a finding with its exact place, replacements and message', async () => {
    const text = '😀 Pienso de que ándo.'
    const start = text.indexOf('de que')
    const { checker } = setup({
      matches: [
        {
          offset: start,
          length: 6,
          rule: 'QUEISMO',
          replacements: ['que'],
          message: 'Dequeísmo.'
        }
      ]
    })

    const findings = await checker.check(text)

    expect(findings).toEqual([
      {
        rule: 'QUEISMO',
        source: 'languagetool',
        category: 'gramatica',
        start,
        end: start + 6,
        text: 'de que',
        replacements: ['que'],
        message: 'Dequeísmo.'
      }
    ])
    expect(text.slice(findings[0]?.start, findings[0]?.end)).toBe(findings[0]?.text)
  })

  it('counts UTF-16 units: an emoji before the match moves the offset by two', async () => {
    const text = '😀😀 hacia'
    const { checker } = setup({
      matches: [
        { offset: 5, length: 5, rule: 'HACIA_NO_TILDE', category: 'DIACRITICS', issueType: 'misspelling' }
      ]
    })

    const [finding] = await checker.check(text)

    expect(finding).toMatchObject({ start: 5, end: 10, text: 'hacia', category: 'ortografia' })
  })

  describe('unknown words', () => {
    const speller = (offset: number, length: number): Match => ({
      offset,
      length,
      rule: 'MORFOLOGIK_RULE_ES',
      category: 'TYPOS',
      issueType: 'misspelling'
    })

    it('keeps a lowercase word that appears once among the speller matches', async () => {
      const text = 'El musculo duele.'
      const { checker } = setup({ matches: [speller(3, 7)] })

      expect(await checker.check(text)).toEqual([
        expect.objectContaining({ rule: 'MORFOLOGIK_RULE_ES', text: 'musculo', category: 'ortografia' })
      ])
    })

    it('drops a capitalised word: it is a name', async () => {
      const { checker } = setup({ matches: [speller(5, 5)] })

      expect(await checker.check('Ve a Tanuk.')).toEqual([])
    })

    it('drops a word the speller flags twice, even if lowercase', async () => {
      const text = 'La tanuki y otra tanuki.'
      const { checker } = setup({ matches: [speller(3, 6), speller(17, 6)] })

      expect(await checker.check(text)).toEqual([])
    })

    it('applies the filter to the speller only: the match of any other rule always stays', async () => {
      const text = 'Pienso de que musculo.'
      const { checker } = setup({
        matches: [
          { offset: 7, length: 6, rule: 'QUEISMO' },
          { offset: 14, length: 7, rule: 'MORFOLOGIK_RULE_ES', category: 'TYPOS', issueType: 'misspelling' }
        ]
      })

      expect((await checker.check(text)).map((f) => f.rule)).toEqual(['QUEISMO', 'MORFOLOGIK_RULE_ES'])
    })
  })

  describe('when LanguageTool cannot answer', () => {
    it('answers nothing without logging a failure when the hub gave no address', async () => {
      const { checker, calls, logs } = setup({ url: null })

      expect(await checker.check('Hola.')).toEqual([])
      expect(calls).toEqual([])
      expect(logs).toEqual(['languagetool: no address; the part is checked without it'])
    })

    it('answers nothing when the server is not ready in 15 seconds, logs once and does not wait again at once', async () => {
      const { checker, logs, clock, events } = setup({ notReady: 1000 })

      expect(await checker.check('Hola.')).toEqual([])
      const waited = clock()
      expect(waited).toBeGreaterThanOrEqual(15_000)
      expect(waited).toBeLessThan(15_500)
      expect(logs).toEqual(['languagetool: not ready after 15 s; the part is checked without it'])
      const polls = events.filter((e) => e === 'languages').length

      expect(await checker.check('Otra.')).toEqual([])
      expect(events.filter((e) => e === 'languages')).toHaveLength(polls)
      expect(logs).toHaveLength(1)
    })

    it('tries to be ready again once the pause is over', async () => {
      const { checker, clock, advance } = setup({ notReady: 1000 })
      await checker.check('Hola.')
      advance(61_000)
      const before = clock()

      await checker.check('Otra.')

      expect(clock() - before).toBeGreaterThanOrEqual(15_000)
    })

    it('answers nothing and logs on an HTTP error', async () => {
      const { checker, logs } = setup({ checkResponse: async () => new Response('boom', { status: 500 }) })

      expect(await checker.check('Hola.')).toEqual([])
      expect(logs).toEqual(['languagetool: the check failed: HTTP 500'])
    })

    it('answers nothing and logs on a network error', async () => {
      const { checker, logs } = setup({
        checkResponse: async () => {
          throw new TypeError('fetch failed')
        }
      })

      expect(await checker.check('Hola.')).toEqual([])
      expect(logs).toEqual(['languagetool: the check failed: fetch failed'])
    })

    it('answers nothing and logs when the check takes longer than its timeout', async () => {
      const { checker, logs } = setup({
        checkResponse: async () => {
          throw new DOMException('The operation was aborted due to timeout', 'TimeoutError')
        }
      })

      expect(await checker.check('Hola.')).toEqual([])
      expect(logs).toEqual(['languagetool: the check failed: timeout after 20 s'])
    })

    it('answers nothing and logs on invalid JSON or an unexpected shape', async () => {
      const bad = setup({ checkResponse: async () => new Response('<html>') })
      const odd = setup({ checkResponse: async () => new Response('{"matches": 3}') })

      expect(await bad.checker.check('Hola.')).toEqual([])
      expect(await odd.checker.check('Hola.')).toEqual([])
      expect(bad.logs).toEqual(['languagetool: the check failed: the answer is not valid'])
      expect(odd.logs).toEqual(['languagetool: the check failed: the answer is not valid'])
    })

    it('ignores a match that does not fit the text, and keeps the others', async () => {
      const { checker } = setup({
        matches: [
          { offset: 90, length: 3, rule: 'QUEISMO' },
          { offset: 0, length: 0, rule: 'QUEISMO' },
          { offset: 0, length: 2, rule: 'QUEISMO' }
        ]
      })

      expect((await checker.check('Hola.')).map((f) => f.text)).toEqual(['Ho'])
    })

    it('asks for readiness again after a failed check, since the server may have stopped', async () => {
      let first = true
      const { checker, events } = setup({
        checkResponse: async () => {
          if (first) {
            first = false
            throw new TypeError('fetch failed')
          }
          return new Response(JSON.stringify(answer([])))
        }
      })

      await checker.check('Uno.')
      await checker.check('Dos.')

      expect(events.filter((e) => e === 'languages')).toHaveLength(2)
    })

    it('treats a rejected readiness poll as not ready yet', async () => {
      let polls = 0
      const checker = createLanguageToolChecker({
        access: { url: URL, request: () => undefined },
        fetch: (async (input: string) => {
          if (input.endsWith('/v2/languages')) {
            polls += 1
            if (polls < 3) throw new TypeError('connect ECONNREFUSED')
            return new Response('[]')
          }
          return new Response(JSON.stringify(answer([])))
        }) as typeof fetch,
        log: () => undefined,
        now: () => 0,
        wait: async () => undefined
      })

      expect(await checker.check('Hola.')).toEqual([])
      expect(polls).toBe(3)
    })
  })

  it('reads the real clock and timers by default', async () => {
    const checker = createLanguageToolChecker({
      access: { url: URL, request: () => undefined },
      fetch: (async () => new Response('[]')) as typeof fetch,
      log: () => undefined
    })

    expect(await checker.check('Hola.')).toEqual([])
  })
})

describe('categoryOf', () => {
  it('maps LanguageTool categories first and issue types otherwise', () => {
    expect(categoryOf({ category: 'TYPOS', issueType: 'grammar' })).toBe('ortografia')
    expect(categoryOf({ category: 'SOMETHING_NEW', issueType: 'typographical' })).toBe('tipografia')
  })

  it('falls back to grammar for what the tables do not know', () => {
    expect(categoryOf({ category: 'SOMETHING_NEW', issueType: 'unheard-of' })).toBe('gramatica')
  })

  it('covers every table entry with a hub category', () => {
    const hub = ['ortografia', 'gramatica', 'puntuacion', 'tipografia', 'lexico', 'estilo']
    for (const value of [
      ...Object.values(CATEGORY_BY_LT_CATEGORY),
      ...Object.values(CATEGORY_BY_LT_ISSUE_TYPE)
    ])
      expect(hub).toContain(value)
  })
})
