import { makeStyles, tokens } from '@fluentui/react-components'
import type { VoiceProblem } from '../use-voice-input'
import { RECORDING_RED } from '../voice-button'

/** What went wrong and what to do about it, for each problem. */
export const PROBLEMS: Record<VoiceProblem, { what: string; next: string }> = {
  'no-microphone': {
    what: 'No microphone could be opened.',
    next: 'Connect a microphone or choose a default input device in Windows, close any app that is using it, then try again.'
  },
  'permission-denied': {
    what: 'The microphone is blocked.',
    next: 'In Windows Settings, open Privacy & security, then Microphone, and allow desktop apps to use it. Then try again.'
  },
  'download-failed': {
    what: 'The speech model could not be downloaded.',
    next: 'Check your internet connection, then try again.'
  },
  'transcription-failed': {
    what: 'Transcription failed.',
    next: 'Try again. If it keeps failing, restart the hub.'
  },
  'no-speech': {
    what: 'Nothing was heard.',
    next: 'Move closer to the microphone and try again.'
  }
}

/** The lilac of Pi's surfaces in the Profiles mockup. */
const PI_TINT = '#f1eafa'
/** Pi's purple in the Profiles mockup. */
const PI_PURPLE = '#5c2e91'

/** Griffel classes of the voice strip. */
export const useStyles = makeStyles({
  strip: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '8px 10px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: PI_TINT,
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  error: { backgroundColor: tokens.colorPaletteRedBackground1 },
  text: { flex: 1, minWidth: 0, margin: 0 },
  what: { display: 'block', fontWeight: tokens.fontWeightSemibold },
  reason: { display: 'block', color: tokens.colorNeutralForeground3, overflowWrap: 'anywhere' },
  actions: { display: 'flex', gap: '4px', flexShrink: 0 },
  progress: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' },
  dot: {
    flexShrink: 0,
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: RECORDING_RED,
    '@media (prefers-reduced-motion: no-preference)': {
      animationName: {
        '0%, 100%': { opacity: 1 },
        '50%': { opacity: 0.35 }
      },
      animationDuration: '1.6s',
      animationIterationCount: 'infinite',
      animationTimingFunction: 'ease-in-out'
    }
  },
  wave: { flex: 1, minWidth: 0, height: '24px', display: 'flex', alignItems: 'center', gap: '2px' },
  bar: { flex: 1, maxWidth: '4px', minHeight: '2px', borderRadius: '2px', backgroundColor: PI_PURPLE },
  time: { flexShrink: 0, minWidth: '34px', fontVariantNumeric: 'tabular-nums', color: PI_PURPLE },
  hint: { flexShrink: 0, color: tokens.colorNeutralForeground3 },
  hidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap'
  }
})
