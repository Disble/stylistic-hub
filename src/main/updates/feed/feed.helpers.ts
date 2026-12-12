import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
import { verifyArtifact } from '../../../shared/signing/verify'
import type { StagedInstaller } from './feed.types'

/** The `latest.yml` of `installer`, as JSON (a YAML subset, read by electron-updater's js-yaml). */
export async function latestYml({ file, component }: StagedInstaller): Promise<string> {
  const bytes = await readFile(file)
  const measured = { sha256: createHash('sha256').update(bytes).digest('hex'), size: bytes.length }
  const check = verifyArtifact(component, measured)
  if (check !== 'ok') throw new Error(`${file} is not the verified installer: ${check}`)
  const sha512 = createHash('sha512').update(bytes).digest('base64')
  const name = basename(file)
  const releaseDate = (await stat(file)).mtime.toISOString()
  // `files` is what electron-updater 6 reads; `path` and `sha512` are the deprecated fallback it still accepts.
  const info = { version: component.version, files: [{ url: name, sha512, size: bytes.length }], path: name }
  return JSON.stringify({ ...info, sha512, releaseDate })
}
