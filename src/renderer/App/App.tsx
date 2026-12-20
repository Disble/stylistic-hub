import { FluentProvider, mergeClasses, Tab, TabList } from '@fluentui/react-components'
import { Fragment, useState } from 'react'
import logo from '../assets/logo.png'
import { type Screen, useLibrary } from '../hub-state'
import { stylisticTheme } from '../theme'
import { useDeveloperSwitches } from '../settings/use-developer-switches'
import { FLUSH_SCREENS, SCREEN_GROUPS, useStyles } from './app.constants'
import { ActiveScreen } from './ActiveScreen'
import { installed } from './app.helpers'

/**
 * Root of the hub window: the navigation rail, the writer's screens at the top and the setup and the record under a
 * separator at the bottom, and the selected screen on its surface.
 */
export function App() {
  const styles = useStyles()
  const [screen, setScreen] = useState<Screen>('home')
  // An experiment the Datasets screen started in the hub: the Experiments screen opens at its page.
  const [experimentToOpen, setExperimentToOpen] = useState<string>()
  const openScreen = (next: Screen) => {
    setExperimentToOpen(undefined)
    setScreen(next)
  }
  const openExperiment = (experimentId: string) => {
    setExperimentToOpen(experimentId)
    setScreen('experiments')
  }
  // The hub's own downloaded update waits for a restart; the server and modules update by themselves.
  const { library } = useLibrary()
  // The developer switches belong to the hub server; the navigation and the Settings screen read the same ones.
  const developer = useDeveloperSwitches()
  const updateReady = library?.components.some((component) => component.update?.state === 'ready') ?? false
  const groups = SCREEN_GROUPS.map((group) => ({
    ...group,
    // The open screen stays: Home's next step opens Word's screen to download the module it needs.
    screens: group.screens.filter(
      (entry) =>
        (!entry.component || entry.value === screen || installed(library, entry.component)) &&
        (!entry.switch || developer.switches[entry.switch])
    )
  }))
  const flush = FLUSH_SCREENS.has(screen)

  return (
    <FluentProvider theme={stylisticTheme}>
      {/* The layout lives on its own element: Fluent copies the provider's className onto every popup layer. */}
      <div className={styles.root}>
        <nav aria-label="Main" className={styles.rail}>
          <img src={logo} alt="Stylistic" className={styles.logo} />
          {groups.map((group, index) => (
            <Fragment key={group.label}>
              {index > 0 && <hr className={styles.separator} />}
              <TabList
                vertical
                appearance="subtle"
                aria-label={group.label}
                selectedValue={screen}
                onTabSelect={(_event, data) => openScreen(data.value as Screen)}
              >
                {group.screens.map(({ value, label, icon: Icon }) => (
                  <Tab
                    key={value}
                    value={value}
                    className={styles.tab}
                    {...(value === 'library' && updateReady && { 'aria-label': `${label}, update ready` })}
                  >
                    <span className={styles.tabContent}>
                      <Icon aria-hidden fontSize={24} />
                      {value === 'library' && updateReady && <span aria-hidden className={styles.dot} />}
                      {label}
                    </span>
                  </Tab>
                ))}
              </TabList>
            </Fragment>
          ))}
        </nav>
        <main className={mergeClasses(styles.surface, flush && styles.surfaceFlush)}>
          <div className={mergeClasses(styles.content, flush && styles.contentFlush)}>
            <ActiveScreen
              screen={screen}
              developer={developer}
              onOpen={openScreen}
              experimentToOpen={experimentToOpen}
              onOpenExperiment={openExperiment}
            />
          </div>
        </main>
      </div>
    </FluentProvider>
  )
}
