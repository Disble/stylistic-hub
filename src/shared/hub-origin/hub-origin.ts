import { FORMER_ORIGIN_URL, HUB_ORIGIN } from './hub-origin.constants'

/** Points every URL of the former hub origin in a manifest at the hub origin; others are left as they are. */
export function pointAtHub(manifest: string): string {
  return manifest.replace(FORMER_ORIGIN_URL, HUB_ORIGIN)
}
