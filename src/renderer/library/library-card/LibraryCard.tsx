import { Badge, Button, Field, MessageBar, MessageBarBody, Select } from '@fluentui/react-components'
import type { Channel } from '../../../shared/bridge'
import { ComponentCard } from '../../ui/component-card'
import { ComponentIcon } from '../../ui/component-icon'
import { HubUpdate } from '../hub-update'
import { historyText } from '../history-text'
import { CHANNELS, OBSIDIAN_MISSING, useStyles } from './library-card.constants'
import { iconOf, installedText, nameOf, stateOf } from './library-card.helpers'
import type { LibraryCardProps } from './library-card.types'

/**
 * One component, on the card Home uses too: its icon and state, its versions, why it cannot be installed here when
 * it cannot, its latest history, and at the foot its channel and the action the engine supports for it.
 */
export function LibraryCard({ component, catalog, run }: LibraryCardProps) {
  const styles = useStyles()
  const { id, kind, offers, channel, history } = component
  const inState = kind !== 'module' || Boolean(component.installed) || component.requested
  const offerText = (on: Channel) => (catalog ? (offers[on] ?? 'None offered') : 'Not checked yet')
  const { title, description } = nameOf(component)
  const unfit = component.notForThisWord === true || component.obsidianMissing === true
  const state = stateOf(component, catalog)
  return (
    <ComponentCard
      title={title}
      {...(description && { caption: description })}
      icon={<ComponentIcon of={iconOf(component)} />}
      badge={
        <Badge appearance="tint" color={state.color}>
          {state.label}
        </Badge>
      }
      details={[
        { term: 'Installed', value: installedText(component), mono: Boolean(component.installed) },
        ...(component.buildRange ? [{ term: 'Word build', value: component.buildRange, mono: true }] : []),
        ...CHANNELS.map(({ value, label }) => ({
          term: `${label} channel`,
          value: offerText(value),
          mono: catalog && offers[value] !== null
        }))
      ]}
      action={
        (inState || kind === 'module') && (
          <>
            {inState && (
              <Field label="Channel" orientation="horizontal" className={styles.channel}>
                <Select
                  disabled={unfit}
                  value={channel}
                  onChange={(_event, data) =>
                    run(() =>
                      window.hub.server.setChannel(kind === 'hub' ? 'hub' : id, data.value as Channel)
                    )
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
            {kind === 'module' &&
              (inState ? (
                <Button className={styles.action} onClick={() => run(() => window.hub.library.uninstall(id))}>
                  Uninstall
                </Button>
              ) : (
                <Button
                  className={styles.action}
                  appearance="primary"
                  disabled={unfit}
                  onClick={() => run(() => window.hub.library.install(id))}
                >
                  Install
                </Button>
              ))}
          </>
        )
      }
    >
      {component.notForThisWord && (
        <MessageBar intent="warning" layout="multiline">
          <MessageBarBody className={styles.note}>
            <span>Not for the Word on this computer</span>
            {component.worksWith && <span>{`Works with ${component.worksWith}`}</span>}
          </MessageBarBody>
        </MessageBar>
      )}
      {component.obsidianMissing && (
        <MessageBar intent="warning" layout="multiline">
          <MessageBarBody className={styles.note}>
            <span>{OBSIDIAN_MISSING.status}</span>
            <span>{OBSIDIAN_MISSING.hint}</span>
          </MessageBarBody>
        </MessageBar>
      )}
      {component.update && <HubUpdate update={component.update} run={run} />}
      {history.length > 0 && (
        <ul className={styles.history} aria-label={`${title} history`}>
          {history.map((line) => (
            <li key={`${line.time}-${line.outcome}-${line.to}`}>{historyText(line)}</li>
          ))}
        </ul>
      )}
    </ComponentCard>
  )
}
