import { spawn as spawnProcess } from 'node:child_process'
import { HUB_PORT } from '../../shared/hub-origin'
import { createSupervisor, type SupervisedChild, type Supervisor } from '../supervisor'
import type { WordSessionOptions } from './word-session.types'

/** Runs PowerShell hidden and forwards what the script reports to the hub's log. */
export function spawnHidden(command: string, args: string[]): SupervisedChild {
  const child = spawnProcess(command, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
  child.stdout.on('data', (chunk: Buffer) => console.log(`word-session: ${chunk.toString().trim()}`))
  child.stderr.on('data', (chunk: Buffer) => console.error(`word-session: ${chunk.toString().trim()}`))
  return {
    on: (_event, listener) => child.on('exit', (code) => listener(code ?? 1)),
    kill: () => child.kill()
  }
}

/**
 * Keeps Stylistic in every Word session for as long as the hub runs. Registering the add-in only lets Word find
 * it; Word loads it when it shows a document that refers to it, so a supervised PowerShell script does that once
 * per Word session through Word's COM automation. Custom code: no tool loads a sideloaded add-in into a running
 * Word (docs/architecture.md).
 */
export function createWordSession({
  script,
  document,
  parentPid,
  logFile,
  spawn = spawnHidden
}: WordSessionOptions) {
  const args = (): string[] => [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-WindowStyle',
    'Hidden',
    '-File',
    script,
    '-Document',
    typeof document === 'function' ? document() : document,
    '-ParentPid',
    String(parentPid),
    '-HubPort',
    String(HUB_PORT),
    ...(logFile ? ['-LogFile', logFile] : [])
  ]
  let supervisor: Supervisor | undefined

  return {
    start() {
      if (supervisor) return
      supervisor = createSupervisor({
        spawn: () => spawn('powershell.exe', args()),
        backoffMs: [2_000, 10_000, 60_000]
      })
      supervisor.start()
    },
    stop() {
      supervisor?.stop()
      supervisor = undefined
    }
  }
}
