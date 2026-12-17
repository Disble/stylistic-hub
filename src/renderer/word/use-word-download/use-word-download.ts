import { useState } from 'react'
import { errorMessage, useLibrary, WORD_MODULE_ID } from '../../hub-state'

/** The catalog download of Word module `moduleId`: install it or check now, with the action in flight and its error. */
export function useWordDownload(moduleId: string = WORD_MODULE_ID) {
  const { library, refresh } = useLibrary()
  const [download, setDownload] = useState<'install' | 'check' | undefined>()
  const [downloadError, setDownloadError] = useState<string | undefined>()

  /** Runs one catalog action, then reads the library again; shows why it failed. */
  const start = (kind: 'install' | 'check', action: () => Promise<void>) => {
    setDownload(kind)
    setDownloadError(undefined)
    action()
      .then(refresh, (reason: unknown) => setDownloadError(errorMessage(reason)))
      .finally(() => setDownload(undefined))
  }

  /** Requests the same catalog installation as the Library screen; nothing is installed automatically. */
  const install = () => start('install', () => window.hub.library.install(moduleId))

  /** Runs a catalog check now, which downloads a requested module. */
  const checkNow = () => start('check', () => window.hub.library.check())

  return { library, download, downloadError, install, checkNow }
}
