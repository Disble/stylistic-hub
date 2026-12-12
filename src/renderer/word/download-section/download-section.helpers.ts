/** Why the Word screen cannot add anything yet: download, offer, or catalog state. */
export function downloadNotice(downloaded: boolean, offer: string | null, catalogKnown: boolean): string {
  if (downloaded)
    return 'Stylistic for Word is downloaded, but the hub is not ready to add it to Word yet. The server may still be starting; the Server screen says more.'
  if (offer)
    return 'Stylistic for Word is not downloaded yet. The hub downloads it from the signed catalog when you install it; nothing is installed automatically.'
  if (catalogKnown) return 'Stylistic for Word is not offered by the catalog, so there is nothing to install.'
  return 'No catalog check has succeeded yet, so the hub does not know what it can download.'
}
