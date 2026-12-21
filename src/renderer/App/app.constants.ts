import { makeStyles, tokens } from '@fluentui/react-components'
import {
  ArrowTrendingLines24Filled,
  ArrowTrendingLines24Regular,
  DataBarVertical24Filled,
  DataBarVertical24Regular,
  Database24Filled,
  Database24Regular,
  Flowchart24Filled,
  Flowchart24Regular,
  Home24Filled,
  Home24Regular,
  Library24Filled,
  Library24Regular,
  PersonNote24Filled,
  PersonNote24Regular,
  Server24Filled,
  Server24Regular,
  Settings24Filled,
  Settings24Regular,
  Sparkle24Filled,
  Sparkle24Regular
} from '@fluentui/react-icons'
import { ExperimentsMark, ObsidianMark, WordMark } from '../ui/brand-marks'
import { screenEntry } from './app.helpers'
import type { Screen } from '../hub-state'
import type { ScreenEntry } from './app.types'

/**
 * The navigation entries in two groups: the writer's screens at the top, the setup and the record at the bottom. An
 * entry with a `component` is that component's own screen, shown only while the component is installed; one with a
 * `switch` is shown only while that developer switch is on. Settings closes the bottom group.
 */
export const SCREEN_GROUPS: {
  label: string
  screens: ScreenEntry[]
}[] = [
  {
    label: 'Writing',
    screens: [
      screenEntry('home', 'Home', Home24Filled, Home24Regular),
      { ...screenEntry('word', 'Word', WordMark, WordMark), component: 'word' },
      { ...screenEntry('obsidian', 'Obsidian', ObsidianMark, ObsidianMark), component: 'obsidian' },
      screenEntry('profiles', 'Profiles', PersonNote24Filled, PersonNote24Regular),
      screenEntry('progress', 'Progress', ArrowTrendingLines24Filled, ArrowTrendingLines24Regular)
    ]
  },
  {
    label: 'Setup',
    screens: [
      {
        ...screenEntry('metrics', 'Metrics', DataBarVertical24Filled, DataBarVertical24Regular),
        switch: 'metrics'
      },
      {
        ...screenEntry('datasets', 'Datasets', Database24Filled, Database24Regular),
        switch: 'experiments'
      },
      {
        ...screenEntry('experiments', 'Experiments', ExperimentsMark, ExperimentsMark),
        switch: 'experiments'
      },
      screenEntry('workflow', 'Workflow', Flowchart24Filled, Flowchart24Regular),
      screenEntry('provider', 'Provider', Sparkle24Filled, Sparkle24Regular),
      screenEntry('server', 'Server', Server24Filled, Server24Regular),
      screenEntry('library', 'Library', Library24Filled, Library24Regular),
      screenEntry('settings', 'Settings', Settings24Filled, Settings24Regular)
    ]
  }
]

/** The screens that fill the surface edge to edge, with their own header band. */
export const FLUSH_SCREENS: ReadonlySet<Screen> = new Set([
  'profiles',
  'progress',
  'workflow',
  'metrics',
  'datasets',
  'experiments'
])

/** Griffel classes from the Stylistic theme tokens. */
export const useStyles = makeStyles({
  root: {
    display: 'flex',
    height: '100vh',
    backgroundColor: tokens.colorNeutralBackground4,
    color: tokens.colorNeutralForeground1
  },
  rail: {
    flex: '0 0 80px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
    padding: '16px 0',
    // Nine entries need some 635px; at the window's smallest (640px with its frame) the rail scrolls instead of
    // cutting Settings off, with no scroll bar over its 80px.
    minHeight: 0,
    overflowY: 'auto',
    scrollbarWidth: 'none'
  },
  logo: { width: '32px', height: '32px', display: 'block' },
  // The line over the setup group, which the free space of the rail pushes to the bottom.
  separator: {
    flex: '0 0 auto',
    marginTop: 'auto',
    width: '32px',
    height: '1px',
    border: 'none',
    backgroundColor: tokens.colorNeutralStroke1
  },
  tab: { width: '72px', padding: '8px 0', justifyContent: 'center' },
  // Inside the tab's content, as the canvas stacks the icon over the label; Fluent's own icon slot sits beside it.
  tabContent: {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200
  },
  // The small dot on the Library item while the hub's update waits, at the icon's top right corner.
  dot: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: '6px',
    width: '8px',
    height: '8px',
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorBrandBackground
  },
  surface: {
    // Relative so a screen's waiting state can center itself in the visible surface.
    position: 'relative',
    flex: '1 1 auto',
    minWidth: 0,
    overflowY: 'auto',
    margin: '8px 8px 8px 0',
    borderRadius: tokens.borderRadiusXLarge,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
    padding: '36px 44px'
  },
  // The Profiles and Workflow screens fill the surface edge to edge and scroll inside, as they have their own panels.
  surfaceFlush: { padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' },
  contentFlush: { flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column' },
  // No max width: each screen uses the whole window, and its card grids (auto-fit) stretch to fill the row.
  content: { minWidth: 0 }
})
