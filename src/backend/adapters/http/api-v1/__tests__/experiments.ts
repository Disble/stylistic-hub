import type { DatabaseSync } from 'node:sqlite'
import { createCanvas } from '../../../../experiments/canvas'
import { createExperimentsService } from '../../../../experiments/experiments-service'
import type { ObservabilityReader } from '../../../../ports/observability-reader'
import { SqliteAnalysisRepository } from '../../../sqlite/analysis-repository'
import { SqliteExperimentRepository } from '../../../sqlite/experiment-repository'

/** The author's record the experiments services of the tests read: empty, with no analysis, unless a test lends it one. */
let lent: Pick<ObservabilityReader, 'analysis'> = { analysis: async () => undefined }

/** Lends the author's record to the experiments services opened next, until `clearRecord()`. */
export function lendRecord(reader: Pick<ObservabilityReader, 'analysis'>): void {
  lent = reader
}

/** Takes the lent record back: the services opened after it read an empty record again. */
export function clearRecord(): void {
  lent = { analysis: async () => undefined }
}

/**
 * The experiments service over the real repository of `db`, with a record that holds nothing unless a test lends it
 * one, and a replay that cannot run: a test that starts ends `failed` at once, saying the record has no such analysis.
 */
export function experimentsOver(db: DatabaseSync) {
  const repository = new SqliteExperimentRepository(db)
  const empty = { analysis: async () => undefined }
  const service = createExperimentsService({
    repository,
    analyses: new SqliteAnalysisRepository(db),
    reader: { analysis: (id) => lent.analysis(id), span: async () => undefined },
    testsReader: empty,
    replay: {
      part: async () => {
        throw new Error('This test has no replay.')
      },
      span: async () => {
        throw new Error('This test has no replay.')
      }
    }
  })
  return { repository, service, canvas: createCanvas({ repository }) }
}
