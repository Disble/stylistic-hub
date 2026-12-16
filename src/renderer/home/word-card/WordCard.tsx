import { Badge, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { DocumentText24Regular } from '@fluentui/react-icons'
import { DEFAULT_WORKS_WITH, wordReady } from '../../hub-state'
import { WordSwitch } from '../../word/word-switch'
import { ComponentCard } from '../component-card'
import { WordDownloadAction } from '../word-download-action'
import { WordManageButton } from '../word-manage-button'
import { useStyles } from './word-card.constants'
import { downloadLabel } from './word-card.helpers'
import type { WordCardProps } from './word-card.types'

/** The Word add-in: its download from the catalog, whether it is added, and the Word screen. */
export function WordCard({
  word,
  server,
  module,
  catalogKnown,
  installing,
  installError,
  onInstall,
  wordSwitch,
  onOpen
}: WordCardProps) {
  const styles = useStyles()
  const inWord = wordReady(word)
  const downloaded = Boolean(module?.installed)
  return (
    <ComponentCard
      title="Word add-in"
      caption={`${word?.worksWith ?? DEFAULT_WORKS_WITH}, on Windows`}
      icon={DocumentText24Regular}
      iconClass={styles.wordIcon}
      badge={
        <Badge appearance="tint" color={inWord ? 'success' : 'warning'}>
          {inWord ? 'Added' : 'Not added'}
        </Badge>
      }
      details={[
        { term: 'Version', value: word?.version ?? '—', mono: true },
        { term: 'Download', value: downloadLabel(module, catalogKnown), mono: true },
        { term: 'Task pane', value: server?.address ?? '—', mono: true }
      ]}
      action={
        <>
          {wordSwitch.shown ? (
            <WordSwitch {...wordSwitch} />
          ) : (
            <WordDownloadAction
              module={module}
              catalogKnown={catalogKnown}
              installing={installing}
              onInstall={onInstall}
            />
          )}
          <WordManageButton
            downloaded={downloaded}
            catalogKnown={catalogKnown}
            inWord={inWord}
            onOpen={onOpen}
          />
          {installError && (
            <MessageBar intent="error">
              <MessageBarBody>{installError}</MessageBarBody>
            </MessageBar>
          )}
        </>
      }
    />
  )
}
