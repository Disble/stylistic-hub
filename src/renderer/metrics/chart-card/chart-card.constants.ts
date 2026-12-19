import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes: the card, its legend, the entries of the legend and the line that says how to read the chart. */
export const useStyles = makeStyles({
  card: {
    display: 'flex',
    flexDirection: 'column',
    rowGap: '14px',
    padding: '20px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    boxShadow: tokens.shadow2,
    // Two cards side by side are as tall as the taller one.
    flexGrow: 1
  },
  legend: {
    display: 'flex',
    flexWrap: 'wrap',
    columnGap: '16px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  legendItem: { display: 'flex', alignItems: 'center', columnGap: '6px' },
  swatch: { width: '10px', height: '10px', borderRadius: tokens.borderRadiusSmall },
  line: { position: 'relative', width: '16px', height: '2px', borderRadius: '1px' },
  dot: {
    position: 'absolute',
    top: '-3px',
    left: '4px',
    width: '8px',
    height: '8px',
    borderRadius: '50%'
  },
  how: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  // The chart's own tooltip sits beside a bar and would cover the next bars: a pointer passes through it. Cut to
  // the room the chart finds above the bar, a tall one would scroll or spill, so it keeps its content's height.
  // The chart's root hides what overflows it, and the tooltip opens inside it: let one near the axis show whole.
  plot: {
    '& .fui-cart__root': { overflow: 'visible' },
    '& .fui-PopoverSurface': {
      pointerEvents: 'none',
      height: 'auto !important',
      maxHeight: 'none !important',
      overflow: 'visible !important'
    },
    // The axis labels are plain text, not the chart's semibold, as the mockup writes them.
    '& .tick text, & .fui-cart__axisTitle': {
      fontSize: '11px',
      fontWeight: tokens.fontWeightRegular,
      fill: tokens.colorNeutralForeground2
    },
    // The label sits 5px nearer its axis than the chart's own, as the mockup writes it.
    '& .fui-cart__xAxis .tick text': { transform: 'translateY(-5px)' }
  }
})
