/** What the download controls need: the request state, the offer and the action in flight. */
export interface DownloadActionsProps {
  requested: boolean
  offer: string | null
  download: 'install' | 'check' | undefined
  onInstall: () => void
  onCheck: () => void
}
