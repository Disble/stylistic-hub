import { makeStyles, tokens } from '@fluentui/react-components'

/** The colors of the Stylistic mark, taken from the logo (`assets/logo.png`). */
export const MARK = {
  quillTip: '#0157bb',
  quill: '#0278e5',
  quillNib: '#0161c4',
  ink: '#1866c2',
  page: '#7daae0',
  sparkle: '#e1a835'
} as const

/** One stroke of the quill: the ink draws, holds, then fades so the next one starts on a clean page. */
const CYCLE = '2400ms'

/** Slow in, slow out: a hand that starts and lifts the stroke. */
const WRITING = 'cubic-bezier(0.65, 0, 0.35, 1)'

/** Under reduced motion nothing moves: the ink only breathes, so the hub still reads as busy. */
const STILL = '@media (prefers-reduced-motion: reduce)'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  // Fills the visible screen surface, whatever its padding or scroll, and centers the mark in it.
  root: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '16px',
    padding: '24px'
  },
  mark: { width: '96px', height: '96px', overflow: 'visible' },
  label: { color: tokens.colorNeutralForeground2 },
  ink: {
    strokeDasharray: 1,
    animationName: {
      '0%': { strokeDashoffset: 1, opacity: 1 },
      '55%': { strokeDashoffset: 0, opacity: 1 },
      '80%': { strokeDashoffset: 0, opacity: 1 },
      '100%': { strokeDashoffset: 0, opacity: 0 }
    },
    animationDuration: CYCLE,
    animationTimingFunction: WRITING,
    animationIterationCount: 'infinite',
    [STILL]: {
      strokeDashoffset: 0,
      animationName: { '0%': { opacity: 0.45 }, '50%': { opacity: 1 }, '100%': { opacity: 0.45 } },
      animationTimingFunction: 'ease-in-out'
    }
  },
  quill: {
    transformBox: 'fill-box',
    transformOrigin: 'bottom left',
    animationName: {
      '0%': { transform: 'translate(0, 0) rotate(0deg)' },
      '55%': { transform: 'translate(5px, 1px) rotate(-3deg)' },
      '80%': { transform: 'translate(5px, 1px) rotate(-3deg)' },
      '100%': { transform: 'translate(0, 0) rotate(0deg)' }
    },
    animationDuration: CYCLE,
    animationTimingFunction: WRITING,
    animationIterationCount: 'infinite',
    [STILL]: { animationName: 'none' }
  },
  sparkle: {
    transformBox: 'fill-box',
    transformOrigin: 'center',
    animationName: {
      '0%': { transform: 'scale(0.6)', opacity: 0.5 },
      '15%': { transform: 'scale(1)', opacity: 1 },
      '40%': { transform: 'scale(0.7)', opacity: 0.7 },
      '100%': { transform: 'scale(0.6)', opacity: 0.5 }
    },
    animationDuration: CYCLE,
    animationTimingFunction: 'ease-out',
    animationIterationCount: 'infinite',
    [STILL]: { animationName: 'none', opacity: 1 }
  }
})
