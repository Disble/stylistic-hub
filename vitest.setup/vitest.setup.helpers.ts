import { vi } from 'vitest'

/**
 * Gives vi.waitFor `timeout` as its default: it has no config option and keeps its own second, which a
 * rollback that writes state in the background outlasts under the pre-commit load. A test's timeout wins.
 */
export function lengthenWaitFor(timeout: number): void {
  const waitFor = vi.waitFor.bind(vi)
  vi.waitFor = ((callback, options) =>
    waitFor(callback, typeof options === 'number' ? options : { timeout, ...options })) as typeof vi.waitFor
}
