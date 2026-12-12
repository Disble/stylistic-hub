import { catalogSchema, envelopeSchema, keyListSchema } from '../../../shared/signing/documents'
import { CATALOG_URL } from '../trust'

/** A response's body as text; a non-2xx status throws, like a network error. */
export async function fetchText(fetcher: typeof fetch, url: string): Promise<string> {
  const response = await fetcher(url)
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`)
  return response.text()
}

/** The four catalog files, or undefined when one of them cannot be fetched. */
export async function fetchCatalogFiles(fetcher: typeof fetch): Promise<string[] | undefined> {
  try {
    return await Promise.all(
      ['keys.json', 'keys.json.sig', 'catalog.json', 'catalog.json.sig'].map((file) =>
        fetchText(fetcher, CATALOG_URL + file)
      )
    )
  } catch {
    return undefined
  }
}

/** The parsed key list, catalog and catalog envelope, or undefined when one is not a valid document. */
export function parseCatalogFiles(keysText: string, catalogText: string, catalogSig: string) {
  try {
    return {
      keys: keyListSchema.parse(JSON.parse(keysText)),
      catalog: catalogSchema.parse(JSON.parse(catalogText)),
      envelope: envelopeSchema.parse(JSON.parse(catalogSig))
    }
  } catch {
    return undefined
  }
}
