import type { LibraryComponent, ServerStatus, WordStatus } from '../../../shared/bridge'
import type { Screen } from '../../hub-state'
import type { useWordSwitch } from '../../word/use-word-switch'

/** What the Word card shows and can do. */
export interface WordCardProps {
  word: WordStatus | undefined
  server: ServerStatus | undefined
  /** The Word module in the Library, if the last catalog check listed it. */
  module: LibraryComponent | undefined
  /** A catalog check succeeded since the hub opened, so the download state is known. */
  catalogKnown: boolean
  installing: boolean
  installError: string | undefined
  onInstall: () => void
  /** Moving to the add-in for this Word, when the one installed here does not work with it. */
  wordSwitch: ReturnType<typeof useWordSwitch>
  onOpen: (screen: Screen) => void
}
