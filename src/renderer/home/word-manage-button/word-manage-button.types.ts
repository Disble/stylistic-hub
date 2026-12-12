import type { Screen } from '../../hub-state'

/** What the Word manage button needs: the download and add state, and how to open a screen. */
export interface WordManageButtonProps {
  downloaded: boolean
  catalogKnown: boolean
  inWord: boolean
  onOpen: (screen: Screen) => void
}
