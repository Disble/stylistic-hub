import type { DeveloperSwitches } from '../../../shared/bridge'

/** What the switches are until the server says otherwise, and what a new install has. */
export const ALL_OFF: DeveloperSwitches = { metrics: false, experiments: false }
