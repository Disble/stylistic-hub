// The update engine's state file, `<userData>/components/state.json` (odd/tasks/update-engine.md S2):
// last seen catalog serial and key list version, the installed versions per component, and the history.
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import { HISTORY_LIMIT, pending } from './state.constants'
import { fresh, stateFile } from './state.helpers'
import { stateSchema, type ComponentState, type HistoryEntry, type UpdateState } from './state.schema'

/** Reads `state.json`; a hub that never checked starts from serial 0 and key list version 0 (trust on first use). */
export async function readState(root: string): Promise<UpdateState> {
  const file = stateFile(root)
  if (!existsSync(file)) return fresh()
  const text = await readFile(file, 'utf8')
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    // A power cut can leave the file filled with zeros. The hub then starts over, as when the file is missing,
    // instead of failing every catalog check until someone deletes it; the next write replaces it.
    console.warn(`${file} is not JSON, so the update state starts over`)
    return fresh()
  }
  return stateSchema.parse(json)
}

/**
 * Writes `data` to `file` through a temporary file in the same directory, flushed to disk, and a rename, so it is
 * never partial.
 * The temporary name is unique per write, so two writers never write into the same temporary file.
 */
export async function writeAtomic(file: string, data: string): Promise<void> {
  const temp = `${file}.${process.pid}-${randomBytes(6).toString('hex')}.tmp`
  try {
    // Flushed before the rename: without it a power cut can leave the renamed file with its size and no content.
    const handle = await open(temp, 'w')
    try {
      await handle.writeFile(data)
      await handle.sync()
    } finally {
      await handle.close()
    }
    await rename(temp, file)
  } catch (error) {
    await rm(temp, { recursive: true, force: true })
    throw error
  }
}

/**
 * Reads the state, lets `change` edit it, and writes it back atomically. Calls on the same root run one after
 * another (the update check and a rollback can edit it at the same time), so no edit is lost.
 */
export function updateState(root: string, change: (state: UpdateState) => void): Promise<UpdateState> {
  const run = async (): Promise<UpdateState> => {
    const state = await readState(root)
    change(state)
    await mkdir(root, { recursive: true })
    await writeAtomic(stateFile(root), `${JSON.stringify(state, null, 2)}\n`)
    return state
  }
  const next = (pending.get(root) ?? Promise.resolve()).then(run)
  pending.set(
    root,
    next.catch(() => undefined)
  )
  return next
}

/** A component's entry, created empty when the component was never installed. */
export function componentState(state: UpdateState, id: string): ComponentState {
  const entry = state.components[id] ?? { current: null, previous: null, bad: [], keyId: null }
  state.components[id] = entry
  return entry
}

/** Appends a history line, keeping the newest `HISTORY_LIMIT`. */
export function addHistory(state: UpdateState, entry: HistoryEntry): void {
  state.history = [...state.history, entry].slice(-HISTORY_LIMIT)
}
