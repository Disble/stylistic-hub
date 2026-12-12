import { readdir } from 'node:fs/promises'

/** The value, or why it could not be read: a report is most needed when something is broken. */
export async function orError<T>(read: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await read()
  } catch (error) {
    return { error: String(error) }
  }
}

/** The names of the regular files directly in `dir`; none when it does not exist yet. */
export async function topLevelFiles(dir: string): Promise<string[]> {
  try {
    return (await readdir(dir, { withFileTypes: true })).filter((e) => e.isFile()).map((e) => e.name)
  } catch {
    return []
  }
}
