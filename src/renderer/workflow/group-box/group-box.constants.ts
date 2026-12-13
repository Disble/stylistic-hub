import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  box: {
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
    border: `1.5px dashed ${tokens.colorNeutralStroke1}`
  },
  request: {
    backgroundColor: tokens.colorPaletteMarigoldBackground1,
    border: `1.5px solid ${tokens.colorPaletteMarigoldBorder1}`
  },
  other: {
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1.5px solid ${tokens.colorNeutralStroke2}`
  },
  heading: { display: 'flex', flexWrap: 'wrap', gap: '2px 8px', alignItems: 'baseline' },
  title: {
    fontWeight: tokens.fontWeightBold,
    fontSize: tokens.fontSizeBase200,
    letterSpacing: '0.02em',
    color: tokens.colorNeutralForeground2
  },
  analysisTitle: { color: tokens.colorBrandForeground1 },
  caption: { fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground2 }
})
