import type { CallToolResult } from '@modelcontextprotocol/server'
import type { RecordedAnalysisDetail } from '../../ports/observability-reader'
import type { LongText, ShortAnalysis } from './mcp.types'

/**
 * What a tool answers: the read's answer as text, by default its JSON as the route of the same name gives it. A
 * read that throws answers a tool error with what it threw.
 */
export async function answered<T>(
  read: Promise<T>,
  format: (value: T) => string = (value) => JSON.stringify(value)
): Promise<CallToolResult> {
  try {
    return { content: [{ type: 'text', text: format(await read) }] }
  } catch (error) {
    return {
      isError: true,
      content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }]
    }
  }
}

/**
 * An analysis with the length of each step's system prompt, input and output in place of the text: in full, one
 * analysis of one part is some 260,000 characters, more than an agent takes from a tool (measured in Claude Code).
 * The `text` tool answers each of them.
 */
export function withTextLengths(detail: RecordedAnalysisDetail): ShortAnalysis {
  return {
    ...detail,
    spans: detail.spans.map(({ system, input, output, ...span }) => ({
      ...span,
      textLengths: { system: system?.length ?? 0, input: input?.length ?? 0, output: output?.length ?? 0 }
    }))
  }
}

/** One long text of one step of an analysis, as it was; throws when the analysis has no step of that id. */
export function textOf(detail: RecordedAnalysisDetail, spanId: string, text: LongText): string {
  const step = detail.spans.find((span) => span.id === spanId)
  if (!step) throw new Error(`No step ${spanId} in this analysis.`)
  return step[text] ?? ''
}
