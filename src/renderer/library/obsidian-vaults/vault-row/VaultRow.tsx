import { Button, MessageBar, MessageBarBody, MessageBarTitle, mergeClasses } from '@fluentui/react-components'
import { CheckmarkCircle16Filled, Warning16Filled } from '@fluentui/react-icons'
import { useStyles } from './vault-row.constants'
import { trustStep, vaultName } from './vault-row.helpers'
import type { VaultRowProps } from './vault-row.types'

/** One vault: its name, its path, whether Stylistic is added, the button that changes that, and what follows. */
export function VaultRow({ vault, justAdded, failure, onAdd, onRemove }: VaultRowProps) {
  const styles = useStyles()
  const name = vaultName(vault.path)
  return (
    <>
      <li className={styles.row}>
        <span className={styles.text}>
          <span className={styles.name}>{name}</span>
          <span className={styles.path}>{vault.path}</span>
        </span>
        {vault.missing ? (
          <span className={mergeClasses(styles.state, styles.missing)}>
            <Warning16Filled aria-hidden />
            Folder not found
          </span>
        ) : vault.installed ? (
          <span className={mergeClasses(styles.state, styles.added)}>
            <CheckmarkCircle16Filled aria-hidden />
            Added
          </span>
        ) : (
          <span className={mergeClasses(styles.state, styles.none)}>Not added</span>
        )}
        {vault.installed ? (
          <Button className={styles.button} onClick={onRemove}>
            Remove
          </Button>
        ) : (
          <Button className={styles.button} appearance="primary" onClick={onAdd}>
            Add Stylistic
          </Button>
        )}
      </li>
      {justAdded && vault.installed && (
        <li>
          <MessageBar intent="info" className={styles.notice}>
            <MessageBarBody>
              <MessageBarTitle>One step left</MessageBarTitle>
              {trustStep(name)}
            </MessageBarBody>
          </MessageBar>
        </li>
      )}
      {failure && (
        <li>
          <MessageBar intent="error">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        </li>
      )}
    </>
  )
}
