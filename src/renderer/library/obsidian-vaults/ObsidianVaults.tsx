import { MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useCallback, useEffect, useState } from 'react'
import type { ObsidianVault } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'
import { Section, Surface } from '../../ui/layout'
import { ADD_FAILED, TITLE, useStyles } from './obsidian-vaults.constants'
import type { ObsidianVaultsProps } from './obsidian-vaults.types'
import { VaultRow } from './vault-row'

/**
 * The vaults Obsidian lists, in their own section under the components, each with the button that adds Stylistic to
 * it or removes it. A vault added during this visit to the screen shows the one step left in Obsidian under its row.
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
      <Section title={TITLE}>
        <MessageBar intent="error">
          <MessageBarBody>{loadFailure}</MessageBarBody>
        </MessageBar>
      </Section>
    )
  if (!vaults) return null
  return (
    <Section
      title={TITLE}
      caption={
        vaults.length > 0
          ? 'Stylistic found these vaults in Obsidian. Add it to each one where you write.'
          : 'No Obsidian vaults were found on this computer. Open Obsidian and create a vault, then come back here.'
      }
    >
      {vaults.length > 0 && (
        <Surface>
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
        </Surface>
      )}
    </Section>
  )
}
