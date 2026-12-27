// The held disk check shared by the tests of the features that install through download.ts. Each suite mocks
// node:fs/promises itself and passes its own mocked `stat`, which it also puts back.
import type { stat } from 'node:fs/promises'
import type { MockedFunction } from 'vitest'

/** Holds every check of the disk made through `mocked` until the returned function is called. */
export function holdProbe(mocked: MockedFunction<typeof stat>, realStat: typeof stat): () => void {
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  mocked.mockImplementation(async (path, options) => {
    await held
    return realStat(path, options as never)
  })
  return release
}
