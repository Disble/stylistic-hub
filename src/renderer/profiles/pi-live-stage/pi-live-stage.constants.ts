import { makeStyles, tokens } from '@fluentui/react-components'

/** The light that crosses the live label: a band of the text a little dimmer than the rest, moving left to right. */
const SWEEP = {
  from: { maskPosition: '100% 0', WebkitMaskPosition: '100% 0' },
  to: { maskPosition: '0% 0', WebkitMaskPosition: '0% 0' }
}

/** Without motion, the label breathes in place: its brightness changes, nothing travels. */
const BREATHE = {
  '0%, 100%': { opacity: 1 },
  '50%': { opacity: 0.6 }
}

/** The dimmer band of the label, as a mask: the text keeps its own solid colour. */
const BAND = 'linear-gradient(100deg, rgba(0,0,0,0.5) 35%, #000 50%, rgba(0,0,0,0.5) 65%)'

/** Griffel classes of the live stage. */
export const useStyles = makeStyles({
  live: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    color: tokens.colorNeutralForeground1
  },
  label: {
    maskImage: BAND,
    WebkitMaskImage: BAND,
    maskSize: '250% 100%',
    WebkitMaskSize: '250% 100%',
    animationName: SWEEP,
    animationDuration: '1.8s',
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite',
    '@media (prefers-reduced-motion: reduce)': {
      maskImage: 'none',
      WebkitMaskImage: 'none',
      animationName: BREATHE,
      animationDuration: '2.4s',
      animationTimingFunction: 'ease-in-out'
    }
  },
  elapsed: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    fontVariantNumeric: 'tabular-nums'
  }
})
