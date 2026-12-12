/** What the download section shows: the catalog and download state, the error and the actions. */
export interface DownloadSectionProps {
  downloaded: boolean
  requested: boolean
  offer: string | null
  catalogKnown: boolean
  download: 'install' | 'check' | undefined
  downloadError: string | undefined
  onInstall: () => void
  onCheck: () => void
}
