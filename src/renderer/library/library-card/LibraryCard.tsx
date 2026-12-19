import { Button, Field, Select } from '@fluentui/react-components'
import type { Channel } from '../../../shared/bridge'
import { Details, Surface } from '../../ui/layout'
import { HubUpdate } from '../hub-update'
import { historyText } from '../history-text'
import { ObsidianVaults } from '../obsidian-vaults'
import { CHANNELS, OBSIDIAN_MISSING, OBSIDIAN_MODULE_ID, useStyles } from './library-card.constants'
import { installedText, nameOf } from './library-card.helpers'
import type { LibraryCardProps } from './library-card.types'

/** One component: versions, channel, the actions the engine supports for it, and its latest history. */
export function LibraryCard({ component, catalog, run }: LibraryCardProps) {
  const styles = useStyles()
  const { id, kind, offers, channel, history } = component
  const inState = kind !== 'module' || Boolean(component.installed) || component.requested
  const offerText = (on: Channel) => (catalog ? (offers[on] ?? 'None offered') : 'Not checked yet')
  const { title, description } = nameOf(component)
  const unfit = component.notForThisWord === true || component.obsidianMissing === true
  return (
    <Surface as="article" label={title}>
      <h3 className={styles.cardTitle}>{title}</h3>
      {description && <p className={styles.status}>{description}</p>}
      {component.notForThisWord && <p className={styles.status}>Not for the Word on this computer</p>}
      {unfit && component.worksWith && <p className={styles.status}>{`Works with ${component.worksWith}`}</p>}
      {component.obsidianMissing && <p className={styles.status}>{OBSIDIAN_MISSING.status}</p>}
      {component.obsidianMissing && <p className={styles.status}>{OBSIDIAN_MISSING.hint}</p>}
      <Details
        items={[
          { term: 'Installed', value: installedText(component), mono: true },
          ...(component.buildRange ? [{ term: 'Word build', value: component.buildRange, mono: true }] : []),
          ...CHANNELS.map(({ value, label }) => ({
            term: `${label} channel`,
            value: offerText(value),
            mono: true
          }))
        ]}
      />
      {inState && (
        <Field label="Channel">
          <Select
            disabled={unfit}
            value={channel}
            onChange={(_event, data) =>
              run(() => window.hub.server.setChannel(kind === 'hub' ? 'hub' : id, data.value as Channel))
            }
          >
            {CHANNELS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      )}
      {component.update && <HubUpdate update={component.update} run={run} />}
      {kind === 'module' && (
        <div>
          {inState ? (
            <Button onClick={() => run(() => window.hub.library.uninstall(id))}>Uninstall</Button>
          ) : (
            <Button
              appearance="primary"
              disabled={unfit}
              onClick={() => run(() => window.hub.library.install(id))}
            >
              Install
            </Button>
          )}
        </div>
      )}
      {id === OBSIDIAN_MODULE_ID && component.installed && <ObsidianVaults moduleId={id} />}
      {history.length > 0 && (
        <ul className={styles.history} aria-label={`${title} history`}>
          {history.map((line) => (
            <li key={`${line.time}-${line.outcome}-${line.to}`}>{historyText(line)}</li>
          ))}
        </ul>
      )}
    </Surface>
  )
}
