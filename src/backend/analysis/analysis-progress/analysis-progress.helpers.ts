import type { LlmProgress } from '../../ports/llm'
import type { AnalysisProgress, AnalysisSection } from '../analysis'
import { PASS_ORDER, SECTION_ORDER } from './analysis-progress.constants'

/** The section the model's own progress stands for; thinking is still reading. */
export function sectionOf(progress: LlmProgress): AnalysisSection {
  switch (progress.type) {
    case 'thinking-start':
    case 'thinking-delta':
      return 'reading'
    case 'writing':
      return 'writing'
    case 'checking':
      return 'checking'
  }
}

/** How far along a value is: the pass first, then the section within it. */
export function rank({ pass, section }: AnalysisProgress): number {
  return PASS_ORDER.indexOf(pass) * SECTION_ORDER.length + SECTION_ORDER.indexOf(section)
}
