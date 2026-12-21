import { makeStyles, tokens } from '@fluentui/react-components'

/** Said in place of the text when the record holds no part of the analysis. */
export const NO_PARTS = 'This analysis recorded no parts.'

/** Said in place of the text when the open part found no stored text in the record. */
export const NO_TEXT = 'This analysis recorded no text of this part.'

/** Griffel classes: the card around the shared recorded text panel. */
export const useStyles = makeStyles({
  card: {
    overflow: 'hidden',
    borderRadius: tokens.borderRadiusMedium,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow2
  }
})
