// Parses resources/word/word-session.ps1 the way Windows PowerShell would, so a syntax error in the Word loader
// fails `bun run check` instead of only showing up on the user's machine as a loader that never loads (it has
// happened twice: a `$name:` reference and a variable that collided with a parameter). Windows-only; skipped with
// a note when powershell.exe is not on PATH.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { LOADER, PARSE_SCRIPT } from './check-word-session/check-word-session.constants'

/** Parses the Word loader with Windows PowerShell and reports what it finds. */
export function checkWordSession(): void {
  if (!existsSync(LOADER)) {
    console.error(`Missing ${LOADER}`)
    process.exit(1)
  }

  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PARSE_SCRIPT], {
      stdio: 'inherit'
    })
    console.log(`${LOADER} parses`)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      console.log('powershell.exe is not on PATH; the Word loader was not parsed')
    } else {
      throw error
    }
  }
}

checkWordSession()
