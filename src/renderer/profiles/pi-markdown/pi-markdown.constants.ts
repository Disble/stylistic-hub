import { makeStyles, tokens } from '@fluentui/react-components'
import remarkGfm from 'remark-gfm'

/** The Markdown extensions on top of CommonMark: tables, strikethrough, task lists and bare links. */
export const PLUGINS = [remarkGfm]

/** Griffel classes of the Markdown in a reply: the elements it can produce, at the size of the chat. */
export const useStyles = makeStyles({
  markdown: {
    minWidth: 0,
    maxWidth: '100%',
    overflowWrap: 'anywhere',
    '& > :first-child': { marginTop: 0 },
    '& > :last-child': { marginBottom: 0 },
    '& p': { margin: '0 0 8px' },
    '& ul, & ol': { margin: '0 0 8px', paddingLeft: '20px' },
    '& li': { margin: '2px 0' },
    '& a': { color: tokens.colorBrandForegroundLink },
    '& code': {
      fontFamily: tokens.fontFamilyMonospace,
      fontSize: '0.92em',
      padding: '1px 4px',
      borderRadius: tokens.borderRadiusSmall,
      backgroundColor: tokens.colorNeutralBackground3
    },
    '& pre': {
      margin: '0 0 8px',
      padding: '8px 10px',
      overflowX: 'auto',
      borderRadius: tokens.borderRadiusMedium,
      backgroundColor: tokens.colorNeutralBackground3
    },
    '& pre code': { padding: 0, backgroundColor: 'transparent' },
    '& blockquote': {
      margin: '0 0 8px',
      padding: '2px 0 2px 10px',
      color: tokens.colorNeutralForeground2,
      borderLeft: `2px solid ${tokens.colorNeutralStroke1}`
    },
    '& h1, & h2, & h3, & h4': {
      margin: '12px 0 4px',
      fontSize: tokens.fontSizeBase300,
      fontWeight: tokens.fontWeightSemibold
    },
    '& hr': { border: 0, borderTop: `1px solid ${tokens.colorNeutralStroke2}`, margin: '10px 0' }
  },
  scroll: { maxWidth: '100%', overflowX: 'auto', margin: '0 0 8px' },
  table: { borderCollapse: 'collapse', fontSize: tokens.fontSizeBase200 },
  cell: {
    padding: '4px 8px',
    textAlign: 'left',
    border: `1px solid ${tokens.colorNeutralStroke2}`
  },
  head: { fontWeight: tokens.fontWeightSemibold, backgroundColor: tokens.colorNeutralBackground3 }
})
