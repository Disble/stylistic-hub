import { makeStyles, tokens } from '@fluentui/react-components'
import {
  bundleIcon,
  DataBarVertical24Filled,
  DataBarVertical24Regular,
  DocumentText24Filled,
  DocumentText24Regular,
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
  Sparkle24Filled,
  Sparkle24Regular,
  type FluentIcon
} from '@fluentui/react-icons'
import type { Screen } from '../hub-state'

/** The navigation entries, in the canvas's order. */
export const SCREENS: { value: Screen; label: string; icon: FluentIcon }[] = [
  { value: 'home', label: 'Home', icon: bundleIcon(Home24Filled, Home24Regular) },
  { value: 'word', label: 'Word', icon: bundleIcon(DocumentText24Filled, DocumentText24Regular) },
  { value: 'server', label: 'Server', icon: bundleIcon(Server24Filled, Server24Regular) },
  { value: 'provider', label: 'Provider', icon: bundleIcon(Sparkle24Filled, Sparkle24Regular) },
  { value: 'library', label: 'Library', icon: bundleIcon(Library24Filled, Library24Regular) },
  { value: 'profiles', label: 'Profiles', icon: bundleIcon(PersonNote24Filled, PersonNote24Regular) },
  { value: 'workflow', label: 'Workflow', icon: bundleIcon(Flowchart24Filled, Flowchart24Regular) },
  { value: 'metrics', label: 'Metrics', icon: bundleIcon(DataBarVertical24Filled, DataBarVertical24Regular) }
]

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
    padding: '16px 0'
  },
  logo: { width: '32px', height: '32px', display: 'block' },
  tab: { width: '64px', padding: '8px 0', justifyContent: 'center' },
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
