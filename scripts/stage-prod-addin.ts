// Copies the bundled add-in into out/addin for the installer, under the production add-in id, so the installed
// hub never shares Word's sideload entry (and its debugger flags) with development. It also stamps the identity the
// hub ships with (resources/addin-shell/manifest.json): the bundled manifest still carries the sample strings the
// add-on project generated it from, and those texts are the add-on's to own later. Until they do, this shell is what
// makes the installed extension read as Stylistic instead of "Commands Group" / "Show Task Pane".
// Usage: bun scripts/stage-prod-addin.ts (part of `bun run dist`)
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { writeAddinDocument } from './addin-document'
import { PRODUCTION_ID, SHELL, SOURCE, TARGET } from './stage-prod-addin/stage-prod-addin.constants'
import { setResource } from './stage-prod-addin/stage-prod-addin.helpers'

/** Stages the bundled add-in into out/addin under the production id, stamped with the shipped identity. */
export function stageProdAddin(): void {
  rmSync(TARGET, { recursive: true, force: true })
  cpSync(SOURCE, TARGET, { recursive: true })
  // The staged manifest, rewritten to the production id and stamped with the shipped identity.
  const manifestFile = join(TARGET, 'manifest.xml')
  // The manifest as bundled for development.
  const manifest = readFileSync(manifestFile, 'utf8')
  // The same manifest under the production id.
  let staged = manifest.replace(/<Id>[^<]+<\/Id>/, `<Id>${PRODUCTION_ID}</Id>`)
  if (staged === manifest) throw new Error(`The add-in manifest has no <Id>: ${manifestFile}`)
  for (const [name, value] of Object.entries(
    JSON.parse(readFileSync(SHELL, 'utf8')) as Record<string, string>
  )) {
    staged = setResource(staged, name, value)
  }
  writeFileSync(manifestFile, staged)
  writeAddinDocument(TARGET)
  console.log(`Staged the production add-in (${PRODUCTION_ID}) into ${TARGET}`)
}

stageProdAddin()
