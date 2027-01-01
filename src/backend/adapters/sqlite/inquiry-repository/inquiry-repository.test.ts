import { describe, expect, it } from 'vitest'
import type { InquiryThread } from '../../../inquiry/conversation/conversation.types'
import { useTempDatabase } from '../hub-database.test.helpers'
import { SqliteInquiryRepository } from './inquiry-repository'

/** The hub database of each test. */
const temp = useTempDatabase('inquiry')

/** A conversation with no turns yet, on a synthetic card. */
function newThread(id: string, anchor = 'azul'): InquiryThread {
  return {
    id,
    context: {
      card: {
        id: 'card-1',
        type: 'track-change',
        category: 'estilo',
        severity: 'low',
        context: `Un bote ${anchor}.`,
        anchor,
        suggestedText: '',
        justification: 'Más "conciso".'
      },
      surrounding: { before: 'El lago.\n', after: 'Anochecía.' }
    },
    turns: []
  }
}

/** An answered turn, with quotes and line breaks. */
const first = { question: '¿Es necesario?', answer: 'Sí: «azul» se repite.\n\n- Dos veces' }
/** The turn after it. */
const second = { question: '¿Y si lo dejo?', answer: 'También "funciona".' }

describe('SqliteInquiryRepository', () => {
  it('has nothing for an unknown conversation', () => {
    expect(new SqliteInquiryRepository(temp.open()).get('missing')).toBeUndefined()
  })

  it('keeps the context and the turns in order across connections', () => {
    const thread = newThread('t1')
    const before = new SqliteInquiryRepository(temp.open())
    expect(before.append(thread, first)).toBe(true)
    expect(before.append({ ...thread, turns: [first] }, second)).toBe(true)
    temp.close()

    const after = new SqliteInquiryRepository(temp.open())

    expect(after.get('t1')).toEqual({ ...thread, turns: [first, second] })
  })

  it('keeps each conversation apart', () => {
    const repository = new SqliteInquiryRepository(temp.open())
    const [one, two] = [newThread('t1'), newThread('t2', 'rojo')]
    repository.append(one, first)
    repository.append(two, second)

    repository.append({ ...one, turns: [first] }, second)

    expect(repository.get('t1')).toEqual({ ...one, turns: [first, second] })
    expect(repository.get('t2')).toEqual({ ...two, turns: [second] })
  })

  it('refuses a turn based on a stale read from another connection and loses none', () => {
    const [mine, other] = [new SqliteInquiryRepository(temp.open()), new SqliteInquiryRepository(temp.open())]
    const thread = newThread('t1')
    expect(mine.append(thread, first)).toBe(true)
    expect(other.append(thread, second)).toBe(false)
    const read = other.get('t1') as InquiryThread
    expect(mine.append(read, second)).toBe(true)

    expect(other.append(read, { question: 'tarde', answer: 'tarde' })).toBe(false)

    expect(mine.get('t1')).toEqual({ ...thread, turns: [first, second] })
  })

  it('refuses a later turn of a conversation that is not stored', () => {
    const repository = new SqliteInquiryRepository(temp.open())

    expect(repository.append({ ...newThread('t1'), turns: [first] }, second)).toBe(false)

    expect(repository.get('t1')).toBeUndefined()
  })

  it('keeps the first context when a later turn brings another', () => {
    const repository = new SqliteInquiryRepository(temp.open())
    const thread = newThread('t1')
    repository.append(thread, first)

    expect(repository.append({ ...newThread('t1', 'rojo'), turns: [first] }, second)).toBe(true)

    expect(repository.get('t1')?.context).toEqual(thread.context)
  })

  it('loads a legacy turn without sources or activity exactly as it was stored', () => {
    const thread = newThread('legacy')
    const db = temp.open()
    db.prepare('INSERT INTO inquiry (id, context, turns) VALUES (?, ?, ?)').run(
      thread.id,
      JSON.stringify(thread.context),
      JSON.stringify([first])
    )

    expect(new SqliteInquiryRepository(db).get('legacy')).toEqual({ ...thread, turns: [first] })
  })

  it('keeps the optional sources, activity and web suggestion of a turn across connections', () => {
    const thread = newThread('t1')
    const cited = {
      ...first,
      sources: [
        {
          number: 1,
          title: 'tilde',
          url: 'https://www.rae.es/dpd/tilde',
          kind: 'specialist' as const,
          consultedAt: '10/03/2026'
        }
      ],
      activity: [{ tool: 'read_rae_entry', query: 'tilde', outcome: 'ok' as const, durationMs: 8 }],
      webSuggested: true as const
    }
    new SqliteInquiryRepository(temp.open()).append(thread, cited)
    temp.close()

    expect(new SqliteInquiryRepository(temp.open()).get('t1')).toEqual({ ...thread, turns: [cited] })
  })

  it('keeps the optional excerpt of sources and the steps of a turn across connections', () => {
    const thread = newThread('t1')
    const rich = {
      ...first,
      sources: [
        {
          number: 1,
          title: 'tilde',
          url: 'https://www.rae.es/dpd/tilde',
          kind: 'specialist' as const,
          excerpt: 'La tilde permite distinguir usos.'
        }
      ],
      steps: [
        { kind: 'read_card' as const, state: 'ok' as const, durationMs: 12 },
        {
          kind: 'search_rae' as const,
          state: 'ok' as const,
          durationMs: 8,
          query: 'tilde',
          result: '1 resultado'
        },
        { kind: 'write_answer' as const, state: 'ok' as const, durationMs: 20 }
      ]
    }
    new SqliteInquiryRepository(temp.open()).append(thread, rich)
    temp.close()

    expect(new SqliteInquiryRepository(temp.open()).get('t1')).toEqual({ ...thread, turns: [rich] })
  })

  it('loads a turn stored before steps existed without adding them', () => {
    const thread = newThread('legacy-no-steps')
    const db = temp.open()
    db.prepare('INSERT INTO inquiry (id, context, turns) VALUES (?, ?, ?)').run(
      thread.id,
      JSON.stringify(thread.context),
      JSON.stringify([first])
    )

    const loaded = new SqliteInquiryRepository(db).get('legacy-no-steps')?.turns[0]
    expect(loaded).toEqual(first)
    expect(loaded).not.toHaveProperty('steps')
  })

  it('keeps alternatives of a turn across connections and loads older turns unchanged', () => {
    const thread = newThread('alternatives')
    const withAlternatives = {
      ...first,
      alternatives: {
        title: 'Opciones',
        options: [{ intent: 'Más breve.', text: 'Sí.' }]
      }
    }
    new SqliteInquiryRepository(temp.open()).append(thread, withAlternatives)
    temp.close()

    expect(new SqliteInquiryRepository(temp.open()).get('alternatives')).toEqual({
      ...thread,
      turns: [withAlternatives]
    })
  })

  it('keeps elapsedMs of a turn with steps and still loads an old turn with steps but no elapsedMs', () => {
    const thread = newThread('elapsed')
    const withElapsed = {
      ...first,
      steps: [{ kind: 'read_card' as const, state: 'ok' as const, durationMs: 12 }],
      elapsedMs: 34
    }
    const oldWithSteps = {
      ...second,
      steps: [{ kind: 'write_answer' as const, state: 'ok' as const, durationMs: 9 }]
    }
    const repository = new SqliteInquiryRepository(temp.open())
    repository.append(thread, withElapsed)
    repository.append({ ...thread, turns: [withElapsed] }, oldWithSteps)
    temp.close()

    expect(new SqliteInquiryRepository(temp.open()).get('elapsed')).toEqual({
      ...thread,
      turns: [withElapsed, oldWithSteps]
    })
  })
})
