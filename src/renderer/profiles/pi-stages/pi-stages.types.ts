import type { PiStageRecord } from '../use-pi-thread'

/** What the list of Pi's stages takes. */
export interface PiStagesProps {
  stages: PiStageRecord[]
  /** What the model said while thinking; shown in a section that starts closed. */
  thinking: string
  /** Pi is still working, so the last stage is the live one; otherwise every stage is finished. */
  working: boolean
}
