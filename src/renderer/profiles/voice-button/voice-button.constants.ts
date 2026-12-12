import { makeStyles } from '@fluentui/react-components'

/** The red of a recording in progress (Fluent's danger foreground). */
export const RECORDING_RED = '#c50f1f'

/** Griffel classes of the microphone button. */
export const useStyles = makeStyles({
  button: { minWidth: 0, flexShrink: 0 },
  recording: { color: RECORDING_RED, ':hover': { color: RECORDING_RED } }
})
