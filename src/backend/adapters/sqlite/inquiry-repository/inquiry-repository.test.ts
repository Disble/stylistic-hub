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
})
