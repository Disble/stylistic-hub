import type { DeveloperState } from '../use-developer-switches'

/** The Settings screen. */
export interface SettingsScreenProps {
  /** The developer switches, held by the app so the navigation follows them. */
  developer: DeveloperState
}
