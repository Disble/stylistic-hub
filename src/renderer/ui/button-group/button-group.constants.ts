import { makeStyles, tokens } from '@fluentui/react-components'

/** Griffel classes of the button group: one bordered group of buttons, the chosen one dark. */
export const useStyles = makeStyles({
  group: {
    display: 'flex',
    flexShrink: 0,
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: '4px',
    overflow: 'hidden'
  },
  option: {
    height: '30px',
    padding: '0 10px',
    border: '0',
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground2,
    font: '600 12px "Segoe UI", sans-serif',
    cursor: 'pointer',
    ':focus-visible': { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: '-2px' }
  },
  small: { height: '24px' },
  large: { height: '32px', fontSize: tokens.fontSizeBase300 },
  pressed: { backgroundColor: tokens.colorNeutralForeground1, color: tokens.colorNeutralForegroundOnBrand }
})
