import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import type { ModelRef } from './retired-model-notice.types'

/** Says why no model is chosen when Pi no longer offers the one the user chose; nothing while a model is chosen. */
export function RetiredModelNotice({ chosen, retired }: { chosen: boolean; retired: ModelRef | undefined }) {
  if (chosen || !retired) return null
  return (
    <MessageBar intent="warning">
      <MessageBarBody>
        Pi no longer offers {retired.provider}/{retired.id}, the model you chose. Choose another model for
        corrections.
      </MessageBarBody>
    </MessageBar>
  )
}
