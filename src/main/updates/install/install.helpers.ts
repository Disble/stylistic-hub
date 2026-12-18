import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { readSchemaState } from '../../../shared/schema-state'
import {
  componentSchema,
  envelopeSchema,
  type Component,
  type KeyList
} from '../../../shared/signing/documents'
import { verifyArtifact, verifyComponent } from '../../../shared/signing/verify'
import { fetchText, type EngineContext } from '../catalog'
import { downloadResumable, fileSize } from '../download'
import { extractZip } from '../extract'
import { readState, writeAtomic } from '../state'
import { BOUND_FIELDS, BUILT_IN_API, SCHEMA_HOLD } from './install.constants'
import { installedSchema, type InstalledVersion } from './install.schema'
import type { CatalogEntry } from './install.types'

/** Reads the record of an installed version. */
export async function readInstalled(root: string, id: string, version: string): Promise<InstalledVersion> {
  return installedSchema.parse(JSON.parse(await readFile(join(root, id, `${version}.json`), 'utf8')))
}

/** The APIs an installed component requires that `component` would no longer provide, by component id. */
async function brokenRequirements(root: string, component: Component): Promise<string[]> {
  const provided = component.provides.api
  if (!Array.isArray(provided)) return []
  const state = await readState(root)
  const broken: string[] = []
  for (const [id, installed] of Object.entries(state.components)) {
    if (id === component.id || !installed.current) continue
    const { requires } = (await readInstalled(root, id, installed.current)).component
    const missing = apis(requires.api).filter((api) => !provided.includes(api))
    if (missing.length > 0) broken.push(`${id} requires api ${missing.join(', ')}`)
  }
  return broken
}

/** The API names of a `requires.api` or `provides.api` value: one name or a list; anything else names none. */
function apis(value: unknown): string[] {
  return [value].flat().filter((api): api is string => typeof api === 'string')
}

/**
 * The APIs a module requires that the current server does not provide (odd/tasks/module-library.md S2): the
 * installed server's `provides.api`, else the built-in backend's. None for a server.
 */
async function missingApis(root: string, component: Component): Promise<string[]> {
  if (component.kind === 'server') return []
  const server = (await readState(root)).components['server']?.current
  const provided = server
    ? apis((await readInstalled(root, 'server', server)).component.provides.api)
    : BUILT_IN_API
  return apis(component.requires.api).filter((api) => !provided.includes(api))
}

/** Whether a failed install's reason is the schema guard's. */
export function isSchemaHold(reason: string): boolean {
  return reason.includes(SCHEMA_HOLD)
}

/**
 * The schema guard (odd/tasks/channels.md S2): a server whose `provides.schemaVersion` is below the database's
 * `minReaderSchema` would refuse the database, so the running server stays; why, or undefined when it may install.
 */
async function schemaHold(context: EngineContext, component: Component): Promise<string | undefined> {
  if (component.kind !== 'server' || !context.database || !existsSync(context.database)) return undefined
  const schema = component.provides['schemaVersion']
  // An unreadable database holds the server like a newer one, instead of aborting the whole check.
  let minReader: number
  try {
    minReader = readSchemaState(context.database).minReaderSchema
  } catch (error) {
    return `${await heldOn(context, component)}${SCHEMA_HOLD} (unreadable: ${(error as Error).message})`
  }
  if (typeof schema === 'number' && schema >= minReader) return undefined
  return `${await heldOn(context, component)}${SCHEMA_HOLD}`
}

/** The start of a schema-guard reason: the server version that stays, and the channel it waits for. */
async function heldOn(context: EngineContext, component: Component): Promise<string> {
  const current = (await readState(context.root)).components[component.id]?.current ?? 'the built-in server'
  return `stays on ${current} until ${component.channel}`
}

/** The JSON value of `text`, or undefined when it is not JSON. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** Fetches, verifies and stores component.json and its envelope in staging; returns them or why not. */
export async function fetchComponent(
  context: EngineContext,
  entry: CatalogEntry,
  keys: KeyList,
  staging: string
): Promise<InstalledVersion | string> {
  let componentText: string, envelopeText: string
  try {
    componentText = await fetchText(context.fetch, entry.componentUrl)
    envelopeText = await fetchText(context.fetch, `${entry.componentUrl}.sig`)
  } catch {
    return 'network'
  }
  await writeFile(join(staging, 'component.json'), componentText)
  await writeFile(join(staging, 'component.json.sig'), envelopeText)
  const component = componentSchema.safeParse(parseJson(componentText))
  const envelope = envelopeSchema.safeParse(parseJson(envelopeText))
  if (!component.success || !envelope.success) return 'invalid_document'
  if (BOUND_FIELDS.some((field) => component.data[field] !== entry[field])) return 'binding_mismatch'
  const signature = verifyComponent(component.data, envelope.data, keys, entry.publisher)
  if (signature !== 'ok') return signature
  const broken = await brokenRequirements(context.root, component.data)
  if (broken.length > 0) return `incompatible: ${broken.join('; ')}`
  const missing = await missingApis(context.root, component.data)
  if (missing.length > 0) return `needs a newer Server: this one does not provide ${missing.join(', ')}`
  const hold = await schemaHold(context, component.data)
  if (hold) return hold
  return { component: component.data, envelope: envelope.data }
}

/** Downloads (or resumes) the artifact and checks its size and sha256; a mismatching file is deleted. */
export async function downloadArtifact(
  context: EngineContext,
  entry: CatalogEntry,
  component: Component,
  file: string
): Promise<string> {
  if (fileSize(file) < component.size && !(await downloadResumable(context.fetch, entry.artifactUrl, file))) {
    return 'network'
  }
  const bytes = await readFile(file)
  const measured = { sha256: createHash('sha256').update(bytes).digest('hex'), size: bytes.length }
  const check = verifyArtifact(component, measured)
  if (check !== 'ok') await rm(file, { force: true })
  return check
}

/** Creates `staging` and discards everything in it but `keep`, the artifact a new attempt resumes. */
export async function prepareStaging(staging: string, keep: string): Promise<void> {
  await mkdir(staging, { recursive: true })
  for (const name of await readdir(staging)) {
    if (name !== keep) await rm(join(staging, name), { recursive: true, force: true })
  }
}

/** Everything up to the rename into `<id>/<version>/`; returns the verified record or why the install stopped. */
export async function stage(
  context: EngineContext,
  entry: CatalogEntry,
  keys: KeyList,
  dir: string
): Promise<InstalledVersion | string> {
  const staging = join(dir, '.staging')
  const zip = join(staging, `${entry.version}.zip`)
  // Leftovers of another version or of an interrupted extraction are discarded; this version's zip is resumed.
  await prepareStaging(staging, basename(zip))
  const installed = await fetchComponent(context, entry, keys, staging)
  if (typeof installed === 'string') return installed
  const download = await downloadArtifact(context, entry, installed.component, zip)
  if (download !== 'ok') return download
  const extracted = join(staging, entry.version)
  const extraction = await extractZip(zip, extracted, installed.component.maxUncompressedSize)
  if (extraction !== 'ok') return extraction
  const target = join(dir, entry.version)
  await rm(target, { recursive: true, force: true })
  await rename(extracted, target)
  await writeAtomic(join(dir, `${entry.version}.json`), `${JSON.stringify(installed, null, 2)}\n`)
  return installed
}

/** Deletes every version folder and record except `keep`, and the staging directory. */
export async function prune(dir: string, keep: (string | null)[]): Promise<void> {
  // manifest.xml is the stable copy Word is registered with and Stylistic.docx the trigger Word is shown for it
  // (module-switch.ts), not versions.
  const kept = new Set([
    'manifest.xml',
    'Stylistic.docx',
    ...keep.flatMap((version) => (version ? [version, `${version}.json`] : []))
  ])
  for (const name of await readdir(dir)) {
    if (!kept.has(name)) await rm(join(dir, name), { recursive: true, force: true })
  }
}
