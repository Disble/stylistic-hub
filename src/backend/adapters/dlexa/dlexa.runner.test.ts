import { beforeEach, describe, expect, it, vi } from 'vitest'

/** The mocked `execFile`, so the default runner is tested without starting any process. */
const { execFile } = vi.hoisted(() => ({ execFile: vi.fn() }))

vi.mock('node:child_process', () => ({ execFile }))

import { runDlexaProcess } from './dlexa.helpers'

describe('runDlexaProcess', () => {
  beforeEach(() => {
    execFile.mockReset()
  })

  it('runs the executable without a shell, with an argument array, timeout, output limit and signal', async () => {
    execFile.mockImplementation(
      (
        _file: string,
        _args: readonly string[],
        _options: Record<string, unknown>,
        done: (error: Error | null, stdout: string) => void
      ) => done(null, '{"ok":true}')
    )
    const signal = new AbortController().signal

    const result = await runDlexaProcess('C:/hub/dlexa.exe', ['--format', 'json', 'dpd', 'tilde'], {
      timeout: 1000,
      maxBuffer: 2048,
      signal
    })

    expect(result).toEqual({ stdout: '{"ok":true}' })
    expect(execFile).toHaveBeenCalledWith(
      'C:/hub/dlexa.exe',
      ['--format', 'json', 'dpd', 'tilde'],
      expect.objectContaining({
        encoding: 'utf8',
        timeout: 1000,
        maxBuffer: 2048,
        shell: false,
        windowsHide: true,
        signal
      }),
      expect.any(Function)
    )
  })

  it('rejects when the process fails and omits the signal when none was given', async () => {
    const failure = new Error('Command failed')
    execFile.mockImplementation(
      (
        _file: string,
        _args: readonly string[],
        _options: Record<string, unknown>,
        done: (error: Error | null, stdout: string) => void
      ) => done(failure, '')
    )

    await expect(
      runDlexaProcess('C:/hub/dlexa.exe', ['--format', 'json', 'dpd', 'tilde'], {
        timeout: 1000,
        maxBuffer: 2048
      })
    ).rejects.toThrow('dlexa falló.')
    expect(execFile.mock.calls[0]?.[2]).not.toHaveProperty('signal')
  })
})
