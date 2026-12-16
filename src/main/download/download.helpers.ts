import { MAX_REDIRECTS } from './download.constants'
import type { AllowedRedirect } from './download.types'

/** True when a redirect target is HTTPS and on a host and path the pins allow. */
function isPinnedRedirect(target: URL, redirects: AllowedRedirect[]): boolean {
  return (
    target.protocol === 'https:' &&
    redirects.some(
      (allowed) => target.origin === allowed.origin && target.pathname.startsWith(allowed.pathPrefix)
    )
  )
}

/** Opens `url`, following redirects by hand so each hop is checked against the pinned hosts. */
export async function open(
  url: string,
  redirects: AllowedRedirect[],
  fetch: typeof globalThis.fetch,
  signal: AbortSignal
) {
  let target = new URL(url)
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    // The query of a CDN redirect holds a signed token, so no message below repeats it.
    const response = await fetch(target.href, {
      signal,
      redirect: 'manual',
      headers: { 'accept-encoding': 'identity' }
    })
    if (response.status < 300 || response.status >= 400) {
      if (!response.ok || !response.body)
        throw new Error(`${target.pathname} answered HTTP ${response.status}.`)
      return response
    }
    const location = response.headers.get('location')
    if (!location) throw new Error(`${target.pathname} redirected nowhere.`)
    const next = new URL(location, target)
    if (!isPinnedRedirect(next, redirects))
      throw new Error(`Refused a redirect to ${next.origin}${next.pathname}.`)
    target = next
  }
  throw new Error(`${new URL(url).pathname} redirected too many times.`)
}
