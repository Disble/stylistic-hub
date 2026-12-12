// The catalog check (odd/tasks/update-engine.md S2): fetch and verify keys.json and catalog.json, then
// remember their version and serial. Any failure leaves the installed components untouched.
import { verifyCatalog, verifyKeyList } from '../../../shared/signing/verify'
import { readState, updateState } from '../state'
import { fetchCatalogFiles, parseCatalogFiles } from './catalog.helpers'
import type { CatalogCheck, EngineContext } from './catalog.types'

/** Fetches and verifies the key list and the catalog with `rootKeys`, storing their version and serial. */
export async function checkCatalog(
  context: EngineContext,
  rootKeys: readonly Buffer[]
): Promise<CatalogCheck> {
  const files = await fetchCatalogFiles(context.fetch)
  if (!files) return { status: 'rejected', reason: 'network' }
  const [keysText, keysSig, catalogText, catalogSig] = files as [string, string, string, string]
  const parsed = parseCatalogFiles(keysText, catalogText, catalogSig)
  if (!parsed) return { status: 'rejected', reason: 'invalid_document' }
  const { keys, catalog, envelope } = parsed
  const state = await readState(context.root)
  const now = context.now()
  const listCheck = verifyKeyList(keys, keysSig.trim(), rootKeys, state.keysVersion, now)
  if (listCheck !== 'ok') return { status: 'rejected', reason: listCheck }
  const catalogCheck = verifyCatalog(catalog, envelope, keys, state.serial, now)
  if (catalogCheck !== 'ok') return { status: 'rejected', reason: catalogCheck }
  await updateState(context.root, (next) => {
    next.serial = catalog.serial
    next.keysVersion = keys.version
  })
  return { status: 'ok', catalog, keys }
}
