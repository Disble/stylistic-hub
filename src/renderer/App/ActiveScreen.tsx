import { HomeScreen } from '../home/HomeScreen'
import { DatasetsScreen } from '../datasets/DatasetsScreen'
import { ExperimentsScreen } from '../experiments/ExperimentsScreen'
import { LibraryScreen } from '../library/LibraryScreen'
import { MetricsScreen } from '../metrics/MetricsScreen'
import { ProviderScreen } from '../provider/ProviderScreen'
import { ServerScreen } from '../server/ServerScreen'
import { ProfilesScreen } from '../profiles/ProfilesScreen'
import { ProgressScreen } from '../progress/ProgressScreen'
import { SettingsScreen } from '../settings/SettingsScreen'
import { WordScreen } from '../word/WordScreen'
import { WorkflowScreen } from '../workflow/WorkflowScreen'
import { ObsidianScreen } from '../obsidian/ObsidianScreen'
import type { ActiveScreenProps } from './app.types'

/** The screen the rail selected: each opens the others it leads to through `onOpen`. */
export function ActiveScreen({
  screen,
  developer,
  onOpen,
  experimentToOpen,
  onOpenExperiment
}: ActiveScreenProps) {
  return (
    <>
      {screen === 'home' && <HomeScreen onOpen={onOpen} />}
      {screen === 'word' && <WordScreen />}
      {screen === 'obsidian' && <ObsidianScreen />}
      {screen === 'server' && <ServerScreen onOpen={onOpen} />}
      {screen === 'provider' && <ProviderScreen onOpenWorkflow={() => onOpen('workflow')} />}
      {screen === 'library' && <LibraryScreen />}
      {screen === 'profiles' && <ProfilesScreen />}
      {screen === 'workflow' && <WorkflowScreen onOpenProvider={() => onOpen('provider')} />}
      {screen === 'progress' && (
        <ProgressScreen {...(developer.switches.metrics && { onOpenMetrics: () => onOpen('metrics') })} />
      )}
      {screen === 'metrics' && <MetricsScreen onOpenProgress={() => onOpen('progress')} />}
      {screen === 'datasets' && <DatasetsScreen onOpenExperiment={onOpenExperiment} />}
      {screen === 'experiments' && (
        <ExperimentsScreen {...(experimentToOpen && { initialId: experimentToOpen })} />
      )}
      {screen === 'settings' && <SettingsScreen developer={developer} />}
    </>
  )
}
