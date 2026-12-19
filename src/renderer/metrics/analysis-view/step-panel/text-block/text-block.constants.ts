import { makeStyles, tokens } from '@fluentui/react-components'
import { BLOCK_MIN_HEIGHT } from '../step-panel.constants'
import type { TextFormat } from './text-block.types'

/** The choices of the format toggle, in order, with their labels. */
export const FORMATS: { value: TextFormat; label: string }[] = [
  { value: 'pretty', label: 'Pretty' },
  { value: 'raw', label: 'Raw' }
]

/** What the copy button says. */
export const COPY_LABEL = 'Copy'

/** What the copy button says once it copied. */
export const COPIED_LABEL = 'Copied'

/** What the tooltip over the Copy button says, only after a copy that worked. */
export const COPIED_TOOLTIP = 'Copied to the clipboard'

/** For how long, in milliseconds, the button says it copied. */
export const COPIED_FOR_MS = 1500

/** Marks the text the find box looks through. */
export const FIND_ATTRIBUTE = 'data-find-text'

/** Griffel classes: a block's header, with its size and tools, over its text. */
export const useStyles = makeStyles({
  block: {
    // Each block asks for an equal share and no more than its text needs, so the room a short block leaves goes to the long ones.
    flex: '1 1 0',
    minHeight: `${BLOCK_MIN_HEIGHT}px`,
    maxHeight: 'max-content',
    display: 'flex',
    flexDirection: 'column',
    rowGap: '6px'
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: '8px',
    minHeight: '28px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2
  },
  title: {
    flexShrink: 0,
    whiteSpace: 'nowrap',
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1
  },
  size: {
    marginLeft: 'auto',
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  tools: { flexShrink: 0, display: 'flex', alignItems: 'center', columnGap: '8px', whiteSpace: 'nowrap' },
  text: {
    margin: 0,
    padding: '10px 12px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    border: `1px solid ${tokens.colorNeutralStroke3}`,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    lineHeight: '18px',
    boxSizing: 'content-box',
    flex: '1 1 auto',
    minHeight: 0,
    overflow: 'auto',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere'
  }
})
