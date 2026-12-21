import { database, setup } from './analysis-workflow-harness'
import { SqliteExperimentRepository } from '../../sqlite/experiment-repository'
import type { LlmPort, StructuredCallInput } from '../../../ports/llm'
import type { RecordedAnalysisDetail, RecordedSpan } from '../../../ports/observability-reader'
import type { Span } from '../../../ports/recorder'
import { createReplay } from '../../../experiments/replay'
import { createExperimentsService } from '../../../experiments/experiments-service'
import {
  fuiste,
  mercado,
  request,
  texts
} from '../../../experiments/experiments-service/experiments-service.test.helpers'

/** The tables the analyses live in, as rows, to see whether anything touched them. */
export function hubTables(): unknown[] {
  return ['analysis', 'analysis_chunk', 'analysis_part', 'suggestion', 'feedback'].map((table) =>
    database().prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()
  )
}

/** The whole setup: a really recorded analysis, a service over real SQLite, and records for the author and the tests. */
export async function arrange(
  answer: () => unknown = () => ({ suggestions: [fuiste()], cleanPatterns: [], conventions: [] })
) {
  const author: Span[] = []
  const staticChecks = {
    languageTool: { check: async () => [] },
    echoes: { check: async () => [] },
    groups: async () => ({ spelling: true, styleHabits: false, overusedPhrases: false })
  }
  const harness = setup({
    recorder: {
      recordSpan: async (span: Span) => void author.push(span),
      recordSuggestions: async () => {},
      recordDecision: async () => {}
    },
    staticChecks
  })
  await harness.run([{ id: 'c1', parts: texts() }])
  const hubId = harness.analyses
    .get('a1')
    ?.chunks[0]?.suggestions.find((s) => s.type === 'track-change' && s.suggestedText === 'fuiste')
    ?.id as string
  const modelRequests = [
    request('m1', 0, 0.25, 100, 20),
    request('m2', 0, 0.1, 50, 10),
    request('m3', 1, 1, 1000, 100)
  ]
  const detail: RecordedAnalysisDetail = {
    analysisId: 'a1',
    documentKey: null,
    spans: [...(author as unknown as RecordedSpan[]), ...modelRequests],
    suggestions: [
      { id: hubId, chunkId: 'c1', part: 0, position: 0, body: fuiste(), decision: 'accept' },
      { id: 'r2', chunkId: 'c1', part: 0, position: 1, body: mercado(), decision: 'reject' }
    ] as unknown as RecordedAnalysisDetail['suggestions']
  }
  const authorSpansBefore = author.length

  /** The tests' record, where the model below writes the request it makes, as the real adapter does. */
  const tests: Span[] = []
  const testsRecorder = {
    recordSpan: async (span: Span) => void tests.push(span),
    recordSuggestions: async () => {},
    recordDecision: async () => {}
  }
  const calls: StructuredCallInput<unknown>[] = []
  let inFlight = 0
  let mostInFlight = 0
  let gate: Promise<void> = Promise.resolve()
  const llm = {
    structuredCall: async (input: StructuredCallInput<unknown>) => {
      calls.push(input)
      inFlight += 1
      mostInFlight = Math.max(mostInFlight, inFlight)
      try {
        await gate
        await testsRecorder.recordSpan({
          id: `t-${calls.length}`,
          analysisId: input.trace?.analysisId ?? null,
          kind: 'model',
          startedAt: 'x',
          endedAt: 'y',
          cost: 0.01,
          inputTokens: 30,
          outputTokens: 4,
          cacheReadTokens: 1,
          cacheWriteTokens: 0
        })
        return input.schema.parse(answer())
      } finally {
        inFlight -= 1
      }
    }
  } as LlmPort
  const replay = createReplay({
    reader: { analysis: async () => detail, span: async () => undefined },
    llm,
    recorder: testsRecorder,
    current: { genre: () => 'general', instructions: async () => undefined }
  })
  const service = createExperimentsService({
    repository: new SqliteExperimentRepository(database()),
    analyses: harness.analyses,
    reader: { analysis: async (id) => (id === 'a1' ? detail : undefined), span: async () => undefined },
    testsReader: {
      analysis: async (id) => {
        const spans = tests.filter((span) => span.analysisId === id) as unknown as RecordedSpan[]
        return spans.length ? { analysisId: id, documentKey: null, spans, suggestions: [] } : undefined
      }
    },
    replay
  })
  return {
    service,
    hubId,
    detail,
    calls,
    tests,
    author,
    authorSpansBefore,
    mostInFlight: () => mostInFlight,
    hold: () => {
      let open!: () => void
      gate = new Promise<void>((resolve) => (open = resolve))
      return open
    }
  }
}
