import type { PipelineOption } from '../../../shared/bridge'

/** The fast-mode box of the header: the option as the server describes it, and how to save it. */
export interface FastModeSettingProps {
  option: Extract<PipelineOption, { kind: 'fastMode' }>
  /** Saves the switch's new value. */
  onSave(enabled: boolean): void
}
