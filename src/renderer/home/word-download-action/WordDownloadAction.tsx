import { Button, Text } from '@fluentui/react-components'
import { useStyles } from './word-download-action.constants'
import type { WordDownloadActionProps } from './word-download-action.types'

/** Installs the Word module from the catalog, or shows its pending request. Renders nothing otherwise. */
export function WordDownloadAction({ module, catalogKnown, installing, onInstall }: WordDownloadActionProps) {
  const styles = useStyles()
  if (!catalogKnown) return null
  if (module?.installed) return null
  if (module?.requested) {
    return (
      <Text size={200} className={styles.caption}>
        Install requested. The hub downloads it at the next catalog check.
      </Text>
    )
  }
  if (!module?.available) return null
  return (
    <Button appearance="primary" disabled={installing} onClick={onInstall}>
      {installing ? 'Installing…' : 'Install Stylistic for Word'}
    </Button>
  )
}
