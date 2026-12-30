import type { DatabaseSync } from 'node:sqlite'
import type { InquiryThread, InquiryTurn } from '../../../inquiry/conversation/conversation.types'
import type { InquiryRepository } from '../../../ports/inquiry-repository'
import type { InquiryRow } from './inquiry-repository.types'

/** Editorial conversations kept in the hub's SQLite database. */
export class SqliteInquiryRepository implements InquiryRepository {
  constructor(private readonly db: DatabaseSync) {}

  get(id: string): InquiryThread | undefined {
    const row = this.db.prepare('SELECT id, context, turns FROM inquiry WHERE id = ?').get(id) as
      InquiryRow | undefined
    return (
      row && {
        id: row.id,
        context: JSON.parse(row.context) as InquiryThread['context'],
        turns: JSON.parse(row.turns) as InquiryTurn[]
      }
    )
  }

  /** One statement checks the turn count and writes, so no other write can come in between. */
  append({ id, context, turns }: InquiryThread, turn: InquiryTurn): boolean {
    const { changes } =
      turns.length === 0
        ? this.db
            .prepare('INSERT INTO inquiry (id, context, turns) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING')
            .run(id, JSON.stringify(context), JSON.stringify([turn]))
        : this.db
            .prepare(
              `UPDATE inquiry SET turns = json_insert(turns, '$[#]', json(?))
               WHERE id = ? AND json_array_length(turns) = ?`
            )
            .run(JSON.stringify(turn), id, turns.length)
    return changes > 0
  }
}
