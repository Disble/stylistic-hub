import { join } from 'node:path'

/** The state file's path under the components directory. */
export function stateFile(root: string): string {
  return join(root, 'state.json')
}
