// The dlexa executable staged into out/dlexa for the installer: pinned version, Windows/amd64, never the local checkout.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { stageDlexa } from './stage-dlexa'
import type { GoRunner } from './stage-dlexa/stage-dlexa.types'

/** Every directory a test made, removed once the file is done. */
const scratches: string[] = []
afterEach(() => {
  for (const dir of scratches.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** A scratch directory for one test. */
function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), 'stage-dlexa-'))
  scratches.push(dir)
  return dir
}

describe('stageDlexa', () => {
  it('installs the pinned dlexa for Windows amd64 into the target directory', () => {
    const target = join(scratch(), 'dlexa')
    const install = vi.fn<GoRunner>((_args, env) => {
      writeFileSync(join(env.GOBIN ?? target, 'dlexa.exe'), 'fake executable')
    })

    const staged = stageDlexa(target, install)

    expect(staged).toBe(target)
    expect(existsSync(join(target, 'dlexa.exe'))).toBe(true)
    expect(install).toHaveBeenCalledExactlyOnceWith(
      ['install', 'github.com/Disble/dlexa/cmd/dlexa@v0.1.1'],
      expect.objectContaining({ GOOS: 'windows', GOARCH: 'amd64', GOBIN: target })
    )
  })

  it.each([
    {
      name: 'the Go toolchain is missing',
      error: Object.assign(new Error('spawnSync go ENOENT'), { code: 'ENOENT' }),
      message: /Go toolchain/i
    },
    {
      name: 'go install fails',
      error: new Error('exit status 1'),
      message: /dlexa v0\.1\.1/
    }
  ])('stops with a clear message when $name', ({ error, message }) => {
    const runner: GoRunner = () => {
      throw error
    }

    expect(() => stageDlexa(join(scratch(), 'dlexa'), runner)).toThrow(message)
  })
})
