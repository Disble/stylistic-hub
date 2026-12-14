import { createElement } from 'react'
import type { LanguageToolStatus } from '../../../shared/bridge'
import type { Step } from '../../StepList'
import { LanguageToolDetail } from './LanguageToolDetail'

/** The setup step for the spelling and grammar checks; `status` is undefined until the first read. */
export function languageToolStep(status: LanguageToolStatus | undefined): Step {
  return {
    label: 'Spelling and grammar checks ready',
    done: status?.state === 'ready',
    state: status?.state === 'downloading' ? 'working' : status?.state === 'failed' ? 'failed' : undefined,
    detail: status && createElement(LanguageToolDetail, { status })
  }
}
