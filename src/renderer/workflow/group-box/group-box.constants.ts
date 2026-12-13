import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the boxes of the approved mockup, from its inline styles. */
export const useStyles = makeStyles({
  box: {
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    padding: '12px 14px 14px',
    borderRadius: '12px'
  },
  analysis: {
    backgroundColor: 'rgba(235, 243, 252, 0.85)',
    border: `1.5px solid ${tokens.colorBrandStroke2}`
  },
  learning: {
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    border: '1.5px dashed #c8c6c4'
  },
  // As wide as the mockup's box, so the caption wraps under the label as it does there.
  request: {
    width: '208px',
    backgroundColor: 'rgba(253, 246, 236, 0.9)',
    border: '1.5px solid #f1d4b3'
  },
  other: {
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1.5px solid ${tokens.colorNeutralStroke2}`
  },
  heading: { display: 'flex', gap: '8px', alignItems: 'baseline' },
  stackedHeading: { flexDirection: 'column', gap: '2px', alignItems: 'stretch' },
  title: {
    fontWeight: tokens.fontWeightBold,
    fontSize: '13px',
    letterSpacing: '0.02em',
    color: tokens.colorNeutralForeground2
  },
  analysisTitle: { color: tokens.colorBrandForeground1 },
  caption: {
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  }
})
