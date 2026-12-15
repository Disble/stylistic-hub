import { Button, MessageBar, MessageBarBody, Spinner } from '@fluentui/react-components'
import { ArrowSync20Regular, CheckmarkCircle16Filled } from '@fluentui/react-icons'
import { useCallback, useEffect, useState } from 'react'
import type { Library } from '../../../shared/bridge'
import { errorMessage } from '../../hub-state'
import { Page, Section } from '../../ui/layout'
import { LibraryCard } from '../library-card'
import { useStyles } from './library-screen.constants'
import { checkText, isUpToDate } from './library-screen.helpers'

/** The library (odd/tasks/module-library.md S5): every component the hub installs, kept current after each check. */
export function LibraryScreen() {
  const styles = useStyles()
  const [library, setLibrary] = useState<Library | undefined>()
  const [error, setError] = useState<string | undefined>()

  const reload = useCallback(() => {
    window.hub.library.list().then(setLibrary, (reason: unknown) => setError(errorMessage(reason)))
  }, [])
  useEffect(() => {
    reload()
    return window.hub.library.onChecked(reload)
  }, [reload])

  /** Runs one action, then reads the library again; shows why it failed. */
  const run = useCallback(
    (action: () => Promise<void>) => {
      setError(undefined)
      action().then(reload, (reason: unknown) => setError(errorMessage(reason)))
    },
    [reload]
  )

  if (!library) return null
  return (
    <Page
      title="Library"
      description="The server, the hub and the modules this hub installs and updates from the signed catalog."
      meta={
        <span role="status" className={styles.check}>
          {isUpToDate(library) && (
            <span className={styles.upToDate}>
              <CheckmarkCircle16Filled aria-hidden />
              Everything is up to date.
            </span>
          )}
          <span>{checkText(library)}</span>
        </span>
      }
      actions={
        <Button
          icon={library.checking ? <Spinner size="tiny" /> : <ArrowSync20Regular />}
          disabled={Boolean(library.checking)}
          onClick={() => run(window.hub.library.check)}
        >
          {library.checking ? 'Checking…' : 'Check now'}
        </Button>
      }
    >
      {library.firstRun && (
        <MessageBar intent="info">
          <MessageBarBody>
            The server is being downloaded: the hub installs it at every catalog check. Pick the modules to
            install with it.
          </MessageBarBody>
        </MessageBar>
      )}
      {error && (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      )}
      <Section title="Components">
        <div className={styles.cards}>
          {library.components.map((component) => (
            <LibraryCard key={component.id} component={component} catalog={library.catalog} run={run} />
          ))}
        </div>
      </Section>
    </Page>
  )
}
