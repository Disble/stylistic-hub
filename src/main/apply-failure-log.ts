// The log of suggestions the task pane could not apply in Word (odd/tasks/locate-failure-log.md). The backend
// reports each one the add-in sends; the add-in owns the on/off setting, so the hub writes every line it receives.
// Each line holds excerpts of the analyzed document. The file sits in the logs folder, so the diagnostics zip takes it.
import { appendFile, mkdir, rename, stat } from 'node:fs/promises'
import { dirname } from 'node:path'

/** Where the log goes once a file reaches this size: one previous file is kept, so at most about twice this. */
const MAX_BYTES = 5 * 1024 * 1024

/** Where the log lives; `maxBytes` is lowered only by tests. */
interface ApplyFailureLogOptions {
  /** `addin-apply-failures.log` in the logs folder; a full one becomes `addin-apply-failures.1.log`. */
  logFile: string
  maxBytes?: number
}

/** The writer. Writes run one at a time, so a rotation never splits or loses a line. */
export function createApplyFailureLog({ logFile, maxBytes = MAX_BYTES }: ApplyFailureLogOptions) {
  let queue: Promise<unknown> = Promise.resolve()
  const rotated = logFile.replace(/\.log$/, '.1.log')

  async function append(line: Record<string, unknown>): Promise<void> {
    await mkdir(dirname(logFile), { recursive: true })
    const size = await stat(logFile).then(
      (s) => s.size,
      () => 0
    )
    if (size >= maxBytes) await rename(logFile, rotated)
    await appendFile(logFile, `${JSON.stringify(line)}\n`)
  }

  return {
    write(line: Record<string, unknown>): Promise<void> {
      const next = queue.then(() => append(line))
      queue = next.catch(() => undefined)
      return next
    }
  }
}
