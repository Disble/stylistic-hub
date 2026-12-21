import type { HubBridge } from '../../shared/bridge'

/** Where the experiments screens' calls come from: the hub API client (`createExperimentsApi`). */
export type ExperimentsSource = HubBridge['experiments']
