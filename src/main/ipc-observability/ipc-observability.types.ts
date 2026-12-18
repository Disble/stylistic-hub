import type { HubBridge } from '../../shared/bridge'

/** Where the record's reads come from: the hub API client (`createObservabilityApi`). */
export type ObservabilitySource = HubBridge['observability']
