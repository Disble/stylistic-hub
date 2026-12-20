import { FluentProvider, mergeClasses, Tab, TabList } from '@fluentui/react-components'
import { Fragment, useState } from 'react'
import logo from '../assets/logo.png'
import { HomeScreen } from '../home/HomeScreen'
import { DatasetsScreen } from '../datasets/DatasetsScreen'
import { type Screen, useLibrary } from '../hub-state'
import { LibraryScreen } from '../library/LibraryScreen'
import { MetricsScreen } from '../metrics/MetricsScreen'
import { ProviderScreen } from '../provider/ProviderScreen'
import { ServerScreen } from '../server/ServerScreen'
import { stylisticTheme } from '../theme'
import { ProfilesScreen } from '../profiles/ProfilesScreen'
import { ProgressScreen } from '../progress/ProgressScreen'
import { SettingsScreen } from '../settings/SettingsScreen'
import { useDeveloperSwitches } from '../settings/use-developer-switches'
import { WordScreen } from '../word/WordScreen'
import { WorkflowScreen } from '../workflow/WorkflowScreen'
import { ObsidianScreen } from '../obsidian/ObsidianScreen'
import { FLUSH_SCREENS, SCREEN_GROUPS, useStyles } from './app.constants'
import { installed } from './app.helpers'

/**
 * Root of the hub window: the navigation rail, the writer's screens at the top and the setup and the record under a
 * separator at the bottom, and the selected screen on its surface.
 */
export function App() {
  const styles = useStyles()
  const [screen, setScreen] = useState<Screen>('home')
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
                onTabSelect={(_event, data) => setScreen(data.value as Screen)}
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
            {screen === 'home' && <HomeScreen onOpen={setScreen} />}
            {screen === 'word' && <WordScreen />}
            {screen === 'obsidian' && <ObsidianScreen />}
            {screen === 'server' && <ServerScreen onOpen={setScreen} />}
            {screen === 'provider' && <ProviderScreen onOpenWorkflow={() => setScreen('workflow')} />}
            {screen === 'library' && <LibraryScreen />}
            {screen === 'profiles' && <ProfilesScreen />}
            {screen === 'workflow' && <WorkflowScreen onOpenProvider={() => setScreen('provider')} />}
            {screen === 'progress' && (
              <ProgressScreen
                {...(developer.switches.metrics && { onOpenMetrics: () => setScreen('metrics') })}
              />
            )}
            {screen === 'metrics' && <MetricsScreen onOpenProgress={() => setScreen('progress')} />}
            {screen === 'datasets' && <DatasetsScreen />}
            {screen === 'settings' && <SettingsScreen developer={developer} />}
          </div>
        </main>
      </div>
    </FluentProvider>
  )
}
