import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useEffect, useState } from 'react'
import type { ObsidianVault } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'
import { ADD_FAILED, useStyles } from './obsidian-vaults.constants'
import type { ObsidianVaultsProps } from './obsidian-vaults.types'
import { VaultRow } from './vault-row'

/**
 * The vaults Obsidian lists, each with the button that adds Stylistic to it or removes it. A vault added during this
 * visit to the screen shows the one step left in Obsidian under its row.
 */
export function ObsidianVaults({ moduleId }: ObsidianVaultsProps) {
  const styles = useStyles()
  const [vaults, setVaults] = useState<ObsidianVault[] | undefined>()
  const [added, setAdded] = useState<string[]>([])
  const [failures, setFailures] = useState<Record<string, string>>({})
  const [loadFailure, setLoadFailure] = useState<string | undefined>()

  const reload = useCallback(
    () =>
      window.hub.obsidian
        .vaults(moduleId)
        .then(setVaults, (reason: unknown) => setLoadFailure(errorMessage(reason))),
    [moduleId]
  )
  useEffect(() => {
    void reload()
  }, [reload])

  /** Runs `action` on the vault at `path`, then reads the vaults again; a failure is worded by `words`. */
  const change = async (
    path: string,
    action: () => Promise<void>,
    afterwards: (paths: string[]) => string[],
    words: (reason: unknown) => string
  ) => {
    setFailures((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== path)))
    try {
      await action()
    } catch (reason) {
      setFailures((current) => ({ ...current, [path]: words(reason) }))
      return
    }
    setAdded(afterwards)
    await reload()
  }

  if (loadFailure)
    return (
      <section className={styles.section}>
        <MessageBar intent="error">
          <MessageBarBody>{loadFailure}</MessageBarBody>
        </MessageBar>
      </section>
    )
  if (!vaults) return null
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        <h4 className={styles.title}>Your Obsidian vaults</h4>
        <p className={styles.line}>
          {vaults.length > 0
            ? 'Stylistic found these vaults in Obsidian. Add it to each one where you write.'
            : 'No Obsidian vaults were found on this computer. Open Obsidian and create a vault, then come back here.'}
        </p>
      </div>
      {vaults.length > 0 && (
        <ul className={styles.list}>
          {vaults.map((vault) => (
            <VaultRow
              key={vault.path}
              vault={vault}
              justAdded={added.includes(vault.path)}
              failure={failures[vault.path]}
              onAdd={() =>
                change(
                  vault.path,
                  () => window.hub.obsidian.install(moduleId, vault.path),
                  (paths) => [...paths, vault.path],
                  () => ADD_FAILED
                )
              }
              onRemove={() =>
                change(
                  vault.path,
                  () => window.hub.obsidian.remove(moduleId, vault.path),
                  (paths) => paths.filter((path) => path !== vault.path),
                  errorMessage
                )
              }
            />
          ))}
        </ul>
      )}
    </section>
  )
}
