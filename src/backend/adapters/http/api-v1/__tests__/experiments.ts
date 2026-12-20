import type { DatabaseSync } from 'node:sqlite'
import { createCanvas } from '../../../../experiments/canvas'
import { createExperimentsService } from '../../../../experiments/experiments-service'
import { SqliteAnalysisRepository } from '../../../sqlite/analysis-repository'
import { SqliteExperimentRepository } from '../../../sqlite/experiment-repository'

/**
 * The experiments service over the real repository of `db`, with a record that holds nothing and a replay that
 * cannot run: a test that starts ends `failed` at once, saying the record has no such analysis.
 */
export function experimentsOver(db: DatabaseSync) {
  const repository = new SqliteExperimentRepository(db)
  const empty = { analysis: async () => undefined }
  const service = createExperimentsService({
    repository,
    analyses: new SqliteAnalysisRepository(db),
    reader: empty,
    testsReader: empty,
    replay: {
      part: async () => {
        throw new Error('This test has no replay.')
      }
    }
  })
  return { repository, service, canvas: createCanvas({ repository }) }
}
