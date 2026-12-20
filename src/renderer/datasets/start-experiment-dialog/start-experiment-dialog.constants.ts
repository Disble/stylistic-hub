import { makeStyles, tokens } from '@fluentui/react-components'

/** The title of the dialog that names a new experiment. */
export const TITLE = 'Start an experiment'

/** The label of the button on the suggestion screen that opens the dialog. */
export const START = 'Start experiment'

/** The dialog's button that closes it without starting anything. */
export const CANCEL = 'Cancel'

/** The dialog's button that starts the experiment with the name given. */
export const CONFIRM = 'Start'

/** The label of the field where the user names the experiment. */
export const NAME = 'Name'

/** What the author decided on a suggestion, as the dialog says it. */
export const DECISION_WORDS = { accept: 'accepted', reject: 'rejected', none: 'not decided' } as const

/** Griffel classes of the approved dialog 07: 480px at most, 24px padding, 16px gaps and content-sized buttons. */
export const useStartExperimentDialogStyles = makeStyles({
  // Fluent's own surface already has 24px padding and 20px margins; the max width is the approved one and shrinks with the window.
  surface: { maxWidth: '480px' },
  body: { rowGap: '16px' },
  content: { display: 'flex', flexDirection: 'column', rowGap: '16px' },
  text: { color: tokens.colorNeutralForeground2 },
  field: { rowGap: '4px' },
  actions: { paddingTop: '8px', columnGap: '8px' },
  // Content-sized buttons of 32px; Fluent's 96px minimum would make the two equal, as the mockup does not.
  button: { minWidth: 0, height: '32px', padding: '0 12px', fontWeight: tokens.fontWeightSemibold },
  confirm: { padding: '0 16px' }
})
