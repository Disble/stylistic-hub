import { execFileSync } from 'node:child_process'
import { DLEXA_VERSION } from './stage-dlexa.constants'

/** Runs `go` inheriting this process's environment plus `env`. */
export function runGo(args: string[], env: NodeJS.ProcessEnv): void {
  execFileSync('go', args, { env, stdio: 'inherit' })
}

/** A clear error for a missing toolchain or a failed build, with the underlying reason. */
export function stagingError(error: unknown): Error {
  if ((error as NodeJS.ErrnoException).code === 'ENOENT')
    return new Error('Go toolchain not found: install Go and put `go` on the PATH to build the installer')
  const reason = error instanceof Error ? error.message : String(error)
  return new Error(`Could not stage dlexa ${DLEXA_VERSION}: go install failed (${reason})`)
}
