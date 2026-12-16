import { join } from 'node:path'
import type { UpdateState } from './state.schema'

/** The state file's path under the components directory. */
export function stateFile(root: string): string {
  return join(root, 'state.json')
}

/** The state of a hub that never checked. */
export function fresh(): UpdateState {
  return { serial: 0, keysVersion: 0, components: {}, history: [] }
}
