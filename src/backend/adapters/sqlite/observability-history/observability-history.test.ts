import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { WorkflowSuggestion } from '../../../analysis/schemas'
import { SqliteAnalysisRepository } from '../analysis-repository'
import { openDatabase } from '../database'
import { SqliteDocumentRepository } from '../document-repository'
import { SqliteFeedbackRepository } from '../feedback-repository'
import { readHistory } from './observability-history'

/** Fresh folder for each test's database file. */
let dir: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hub-history-'))
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

/** A document key as the add-in sends it. */
const DOC = '6f0c1a52-3d8e-4b6f-9a51-2c7d8e9f0a1b'

/** A replacement suggestion. */
const FIX: WorkflowSuggestion = {
  context: 'ni persona mayores que',
  anchor: 'persona mayores',
  justification: 'Concordancia de número.',
  category: 'gramatica',
  severity: 'high',
  type: 'track-change',
  suggestedText: 'personas mayores'
}

describe('readHistory', () => {
  it('reads what the hub database already holds as records, with no case and no origin', () => {
    const db = openDatabase(join(dir, 'stylistic.db'))
    new SqliteDocumentRepository(db).resolve({ documentKey: DOC })
    const analyses = new SqliteAnalysisRepository(db)
    analyses.create({ id: 'a1', documentId: DOC, chunks: [{ id: 'c1', parts: 2 }] })
    const [id] = analyses.completePart('a1', 'c1', 1, [FIX], 0)
    const feedback = new SqliteFeedbackRepository(db)
    const plain = feedback.create({ id: 'f1', suggestionId: id as string, action: 'accept' })
    const commented = feedback.create({
      id: 'f2',
      suggestionId: id as string,
      action: 'reject',
      comment: 'No.'
    })
    const proposed = feedback.create({
      id: 'f3',
      suggestionId: id as string,
      action: 'accept',
      proposal: { text: 'personas mayores todavía', origin: 'alternative' },
      consulted: true
    })
    const consulted = feedback.create({
      id: 'f5',
      suggestionId: id as string,
      action: 'reject',
      consulted: true
    })
    db.prepare(
      `INSERT INTO feedback (id, suggestion_id, action, status, proposal_text, created_at)
       VALUES ('f4', ?, 'accept', 'completed', 'sin origen', '2026-12-01T00:00:00.000Z')`
    ).run(id as string)

    const history = readHistory(db)

    expect(history.suggestions).toEqual([
      {
        id,
        analysisId: 'a1',
        chunkId: 'c1',
        part: 1,
        position: 0,
        category: 'gramatica',
        severity: 'high',
        case: null,
        origin: null,
        body: JSON.stringify(FIX)
      }
    ])
    expect(history.decisions).toEqual([
      { id: 'f1', suggestionId: id, action: 'accept', hasComment: false, createdAt: plain.createdAt },
      { id: 'f2', suggestionId: id, action: 'reject', hasComment: true, createdAt: commented.createdAt },
      {
        id: 'f3',
        suggestionId: id,
        action: 'accept',
        hasComment: false,
        proposal: { text: 'personas mayores todavía', origin: 'alternative' },
        consulted: true,
        createdAt: proposed.createdAt
      },
      {
        id: 'f5',
        suggestionId: id,
        action: 'reject',
        hasComment: false,
        consulted: true,
        createdAt: consulted.createdAt
      },
      {
        id: 'f4',
        suggestionId: id,
        action: 'accept',
        hasComment: false,
        createdAt: '2026-12-01T00:00:00.000Z'
      }
    ])
    db.close()
  })

  it('reads nothing from a hub database with no analyses', () => {
    const db = openDatabase(join(dir, 'stylistic.db'))
    expect(readHistory(db)).toEqual({ suggestions: [], decisions: [] })
    db.close()
  })
})
