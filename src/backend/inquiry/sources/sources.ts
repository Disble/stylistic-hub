import type { LlmTool } from '../../ports/llm'
import type { SpecialistSource, WebSearchSource } from '../../ports/research'
import { createSourceRegistry, entryTool, searchTool, webSearchTool } from './sources.helpers'

/**
 * The tools of one question, sharing a numbering that starts at 1 for each question.
 * Call it once per question so later questions never reuse the previous turn's numbers; the web tool is
 * included only when the question carries the author's permission for it.
 */
export function createResearchTools(source?: SpecialistSource, web?: WebSearchSource): LlmTool[] {
  const registry = createSourceRegistry()
  return [
    ...(source ? [searchTool(source, registry), entryTool(source, registry)] : []),
    ...(web ? [webSearchTool(web, registry)] : [])
  ]
}
