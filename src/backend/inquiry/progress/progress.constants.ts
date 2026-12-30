import type { InquiryStepKind } from './progress.types'

/** The tool names the investigator reports as steps, and the step kind each is. */
export const TOOL_KINDS: Record<string, InquiryStepKind | undefined> = {
  search_rae: 'search_rae',
  read_rae_entry: 'read_rae_entry',
  search_web: 'search_web'
}
