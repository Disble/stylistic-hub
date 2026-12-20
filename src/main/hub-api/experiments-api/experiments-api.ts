import type { HubBridge } from '../../../shared/bridge'
import { CALL_TIMEOUT_MS, EXPERIMENTS_PATH } from '../hub-api.constants'
import type { HubConnection } from '../hub-api.types'
import { createHubClient } from '../hub-client'
import {
  CanvasCardSchema,
  CanvasSchema,
  ExperimentCreatedSchema,
  ExperimentDetailSchema,
  TestSchema
} from '../../../shared/experiments'
import { AnalysisDetailSchema } from '../observability-api/observability-api.schema'
import { ExperimentListSchema } from './experiments-api.schema'

/**
 * The experiments of API v1 (`/experiments`, docs/api.md) as the bridge's `experiments` area, through the hub's
 * HTTPS client: the start from a suggestion, the list, one experiment with its tests, its canvas, and the choice and
 * the comment on a card, the start of a planned test, which is the one thing that spends, the end of a session and the
 * record of a test. Every answer is checked against what the screens draw.
 */
export function createExperimentsApi(connection: HubConnection): HubBridge['experiments'] {
  const { read } = createHubClient(connection)
  return {
    open: async (name, suggestionId) =>
      (
        await read(
          {
            path: EXPERIMENTS_PATH,
            method: 'POST',
            body: { name, suggestionId },
            timeoutMs: CALL_TIMEOUT_MS
          },
          ExperimentCreatedSchema
        )
      ).id,
    list: async () =>
      (await read({ path: EXPERIMENTS_PATH, timeoutMs: CALL_TIMEOUT_MS }, ExperimentListSchema)).experiments,
    get: (experimentId) =>
      read(
        { path: `${EXPERIMENTS_PATH}/${encodeURIComponent(experimentId)}`, timeoutMs: CALL_TIMEOUT_MS },
        ExperimentDetailSchema
      ),
    startTest: (testId) =>
      read(
        {
          path: `${EXPERIMENTS_PATH}/tests/${encodeURIComponent(testId)}/start`,
          method: 'POST',
          timeoutMs: CALL_TIMEOUT_MS
        },
        TestSchema
      ),
    close: (experimentId) =>
      read(
        {
          path: `${EXPERIMENTS_PATH}/${encodeURIComponent(experimentId)}/close`,
          method: 'POST',
          timeoutMs: CALL_TIMEOUT_MS
        },
        ExperimentDetailSchema
      ),
    testRecord: (testId) =>
      read(
        {
          path: `${EXPERIMENTS_PATH}/tests/${encodeURIComponent(testId)}/record`,
          timeoutMs: CALL_TIMEOUT_MS
        },
        AnalysisDetailSchema
      ),
    canvas: async (experimentId) =>
      (
        await read(
          {
            path: `${EXPERIMENTS_PATH}/${encodeURIComponent(experimentId)}/canvas`,
            timeoutMs: CALL_TIMEOUT_MS
          },
          CanvasSchema
        )
      ).cards,
    choose: (cardId, choice) =>
      read(
        {
          path: `${EXPERIMENTS_PATH}/cards/${encodeURIComponent(cardId)}/choice`,
          method: 'POST',
          body: { choice },
          timeoutMs: CALL_TIMEOUT_MS
        },
        CanvasCardSchema
      ),
    comment: (cardId, comment) =>
      read(
        {
          path: `${EXPERIMENTS_PATH}/cards/${encodeURIComponent(cardId)}/comment`,
          method: 'POST',
          body: { comment },
          timeoutMs: CALL_TIMEOUT_MS
        },
        CanvasCardSchema
      )
  }
}
