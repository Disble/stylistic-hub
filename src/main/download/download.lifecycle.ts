import { PROGRESS_STEP } from './download.constants'
import type { DownloadLifecycleOptions, DownloadLifecycleStatus } from './download.types'

/**
 * The in-process lifecycle every pinned download shares: the last in-flight or failed status, listeners,
 * one download at a time, cancellation before or during the disk probe, byte progress and the outcome
 * after a failure. Probes, staging, verification and cleanup stay in each feature.
 */
export function createDownloadLifecycle<TStatus extends DownloadLifecycleStatus>({
  totalBytes,
  probe,
  ready,
  absent,
  failed,
  install,
  cleanup
}: DownloadLifecycleOptions<TStatus>) {
  const listeners = new Set<(status: TStatus) => void>()
  /** The download in flight or the failure of the last one; undefined when the disk decides. */
  let current: TStatus | undefined
  let running: Promise<TStatus> | undefined
  let controller: AbortController | undefined

  const publish = (status: TStatus) => {
    current = status.state === 'downloading' || status.state === 'failed' ? status : undefined
    for (const listener of listeners) listener(status)
  }

  const status = async (): Promise<TStatus> => current ?? probe()

  const run = async (signal: AbortSignal): Promise<TStatus> => {
    let received = 0
    let published = 0
    // Both status unions carry this exact downloading member; the rest of the status stays feature-specific.
    const downloading = (receivedBytes: number) =>
      ({ state: 'downloading', receivedBytes, totalBytes }) as TStatus
    const onBytes = (bytes: number) => {
      received += bytes
      if (received - published >= totalBytes * PROGRESS_STEP) {
        published = received
        publish(downloading(received))
      }
    }
    try {
      await install({ signal, begin: () => publish(downloading(0)), onBytes })
      const outcome = ready()
      publish(outcome)
      return outcome
    } catch (error) {
      await cleanup()
      const outcome = signal.aborted
        ? absent()
        : failed(error instanceof Error ? error.message : String(error))
      publish(outcome)
      return outcome
    }
  }

  return {
    status,
    start() {
      running ??= (async () => {
        // A cancel can land while the disk is still being checked, so the controller exists before that.
        const own = new AbortController()
        controller = own
        const found = await probe()
        if (found.state === 'absent' && !own.signal.aborted) return run(own.signal)
        publish(found)
        return found
      })().finally(() => {
        controller = undefined
        running = undefined
      })
      return running
    },
    async cancel() {
      controller?.abort()
      await running
    },
    onStatus(listener: (status: TStatus) => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    }
  }
}
