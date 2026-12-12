import { makeStyles, tokens } from '@fluentui/react-components'

/** What a thumbnail has in common, whatever its size. */
const FRAME = {
  position: 'relative',
  flexShrink: 0,
  borderRadius: tokens.borderRadiusMedium,
  border: `1px solid ${tokens.colorNeutralStroke2}`,
  backgroundColor: tokens.colorNeutralBackground3
} as const

/** Griffel classes of the strip of thumbnails. */
export const useStyles = makeStyles({
  strip: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '6px' },
  small: { ...FRAME, width: '56px', height: '56px' },
  large: { ...FRAME, width: '88px', height: '88px' },
  open: {
    display: 'block',
    width: '100%',
    height: '100%',
    padding: 0,
    border: 0,
    borderRadius: 'inherit',
    overflow: 'hidden',
    cursor: 'zoom-in',
    backgroundColor: 'transparent',
    ':hover': { outline: `2px solid ${tokens.colorBrandStroke2}`, outlineOffset: '-1px' },
    ':focus-visible': { outline: `2px solid ${tokens.colorBrandStroke1}`, outlineOffset: '2px' }
  },
  thumb: { display: 'block', width: '100%', height: '100%', objectFit: 'cover' },
  remove: {
    position: 'absolute',
    top: '-6px',
    right: '-6px',
    minWidth: '20px',
    width: '20px',
    height: '20px',
    padding: 0,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke1}`
  }
})
