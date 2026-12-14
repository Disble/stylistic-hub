import {
  ChatSparkle20Regular,
  Comment20Regular,
  CommentText20Regular,
  Cube20Regular,
  Document20Regular,
  DocumentText20Regular,
  Person20Regular,
  Sparkle20Regular,
  TextBulletListCheckmark20Regular
} from '@fluentui/react-icons'
import type { FluentIcon } from '@fluentui/react-icons'

/** The pictures the server can name for a step, each drawn like the approved mockup's. */
export const STEP_ICONS = new Map<string, FluentIcon>([
  ['document', Document20Regular],
  ['checks', TextBulletListCheckmark20Regular],
  ['instructions', DocumentText20Regular],
  ['sparkle', Sparkle20Regular],
  ['comment', Comment20Regular],
  ['feedback', CommentText20Regular],
  ['person', Person20Regular],
  ['assist', ChatSparkle20Regular]
])

/** What a step with no icon, or one this hub does not know, is drawn with. */
export const GENERIC_ICON = Cube20Regular

/** The name the generic picture goes by. */
export const GENERIC_ICON_NAME = 'generic'
