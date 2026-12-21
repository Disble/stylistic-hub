import { Button } from '@fluentui/react-components'
import { COPIED_LABEL, COPY_LABEL } from './copy-button.constants'
import type { CopyButtonProps } from './copy-button.types'
import { useCopy } from './use-copy'

/** Copies `text` to the clipboard and says so for a moment; a clipboard that refuses leaves it as it was. */
export function CopyButton({ text }: CopyButtonProps) {
  const { copied, copy } = useCopy(text)
  return <Button onClick={() => void copy()}>{copied ? COPIED_LABEL : COPY_LABEL}</Button>
}
