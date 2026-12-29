// Stages the dlexa executable the installer packs, the specialist source the backend runs. It installs the pinned
// release from the Go module proxy with a dedicated GOBIN, so Go verifies the source checksum and no local
// checkout is involved. Usage: bun scripts/stage-dlexa.ts (part of `bun run dist` and `bun run dist:dir`)
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { DLEXA_PACKAGE, DLEXA_TARGET, DLEXA_VERSION } from './stage-dlexa/stage-dlexa.constants'
import { runGo, stagingError } from './stage-dlexa/stage-dlexa.helpers'
import type { GoRunner } from './stage-dlexa/stage-dlexa.types'

/**
 * Installs dlexa into `target` (GOBIN) for Windows amd64 and returns the directory it used. The destination is
 * a parameter of the build, never of a command line: the release scripts and the tests choose it in code.
 */
export function stageDlexa(target: string, run: GoRunner = runGo): string {
  const out = resolve(target)
  mkdirSync(out, { recursive: true })
  const env = { ...process.env, GOOS: 'windows', GOARCH: 'amd64', GOBIN: out }
  try {
    run(['install', `${DLEXA_PACKAGE}@${DLEXA_VERSION}`], env)
  } catch (error) {
    throw stagingError(error)
  }
  console.log(`Staged dlexa ${DLEXA_VERSION} into ${out}`)
  return out
}

// Bun runs this file as the command in `bun run dist`; a test imports it instead and stages into its own
// scratch directory, so a test never decides where the release directory goes.
if ((process.argv[1] ?? '').split(/[\\/]/).pop() === 'stage-dlexa.ts') stageDlexa(DLEXA_TARGET)
