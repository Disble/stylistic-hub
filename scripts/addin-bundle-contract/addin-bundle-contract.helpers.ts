import { TASKPANE_SOURCE } from './addin-bundle-contract.constants'

/** The origin of the task pane page, or undefined when the manifest names none. */
export function taskpaneOrigin(manifest: string): string | undefined {
  const url = TASKPANE_SOURCE.exec(manifest)?.[1]
  if (!url || !URL.canParse(url)) return undefined
  return new URL(url).origin
}
