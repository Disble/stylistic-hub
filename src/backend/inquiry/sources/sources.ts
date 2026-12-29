import type { LlmTool } from '../../ports/llm'
import type { SpecialistSource } from '../../ports/research'
import { createSourceRegistry, entryTool, searchTool } from './sources.helpers'

/**
 * The specialist tools of one question, sharing a numbering that starts at 1 for each question.
 * Call it once per question so later questions never reuse the previous turn's numbers.
 */
export function createResearchTools(source: SpecialistSource): LlmTool[] {
  const registry = createSourceRegistry()
  return [searchTool(source, registry), entryTool(source, registry)]
}
