import { IPC_PREFIX } from './hub-state.constants'

/** A rejection's text without Electron's IPC prefix, so the user reads what the main process said. */
export function withoutIpcPrefix(message: string): string {
  return message.replace(IPC_PREFIX, '')
}
