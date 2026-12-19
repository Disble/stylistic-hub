import { createHmac } from 'node:crypto'

/**
 * A module's token: HMAC-SHA256 of `module:<id>` keyed by the hub token. Both the backend (which checks it)
 * and the main process (which hands it to a module that is not served, such as an Obsidian plugin) derive it
 * with this one function, so nothing new is stored and a new hub token renews it.
 */
export function moduleToken(hubToken: string, id: string): string {
  return createHmac('sha256', hubToken).update(`module:${id}`).digest('hex')
}
