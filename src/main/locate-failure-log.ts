// The opt-in log of suggestions the task pane could not find in Word (odd/tasks/locate-failure-log.md). The
// backend reports each one; this writes it only while the user has the Server screen's switch on, because each
// line holds excerpts of the analyzed document. The file sits in the logs folder, so the diagnostics zip takes it.
import { appendFile, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/** Where the log goes once a file reaches this size: one previous file is kept, so at most about twice this. */
const MAX_BYTES = 5 * 1024 * 1024

/** Where the switch and the log live; `maxBytes` is lowered only by tests. */
interface LocateFailureLogOptions {
  /** The hub's own settings file for diagnostics, `{ "locateFailureLog": boolean }`. */
  settingsFile: string
  /** `addin-locate-failures.log` in the logs folder; a full one becomes `addin-locate-failures.1.log`. */
  logFile: string
  maxBytes?: number
}

/** The switch and the writer. Writes run one at a time, so a rotation never splits or loses a line. */
export function createLocateFailureLog({
  settingsFile,
  logFile,
  maxBytes = MAX_BYTES
}: LocateFailureLogOptions) {
  let cached: boolean | undefined
  let queue: Promise<unknown> = Promise.resolve()
  const rotated = logFile.replace(/\.log$/, '.1.log')

  async function enabled(): Promise<boolean> {
    if (cached === undefined) {
      try {
        cached =
          (JSON.parse(await readFile(settingsFile, 'utf8')) as { locateFailureLog?: unknown })
            .locateFailureLog === true
      } catch {
        // Missing or unreadable: the user never turned it on, so nothing is written.
        cached = false
      }
    }
    return cached
  }

  async function append(line: Record<string, unknown>): Promise<void> {
    if (!(await enabled())) return
    await mkdir(dirname(logFile), { recursive: true })
    const size = await stat(logFile).then(
      (s) => s.size,
      () => 0
    )
    if (size >= maxBytes) await rename(logFile, rotated)
    await appendFile(logFile, `${JSON.stringify(line)}\n`)
  }

  return {
    enabled,
    async setEnabled(on: boolean): Promise<void> {
      await mkdir(dirname(settingsFile), { recursive: true })
      await writeFile(settingsFile, JSON.stringify({ locateFailureLog: on }))
      cached = on
    },
    write(line: Record<string, unknown>): Promise<void> {
      const next = queue.then(() => append(line))
      queue = next.catch(() => undefined)
      return next
    }
  }
}
