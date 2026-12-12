import { Button } from '@fluentui/react-components'
import type { WordManageButtonProps } from './word-manage-button.types'

/** Opens the Word screen to add Stylistic, or to manage it once downloaded. Renders nothing otherwise. */
export function WordManageButton({ downloaded, catalogKnown, inWord, onOpen }: WordManageButtonProps) {
  if (!downloaded && catalogKnown) return null
  return (
    <Button appearance={inWord ? 'secondary' : 'primary'} onClick={() => onOpen('word')}>
      {inWord ? 'Manage Word' : 'Add to Word'}
    </Button>
  )
}
