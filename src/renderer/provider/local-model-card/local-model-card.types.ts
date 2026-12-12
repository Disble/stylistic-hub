import type { LocalModel } from '../../../shared/bridge'

/** The connected model server, if any, and how to connect or disconnect it. */
export interface LocalModelCardProps {
  local: LocalModel | undefined
  onConnect(baseUrl: string): Promise<void>
  onDisconnect(): Promise<void>
}
