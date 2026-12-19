import { OBSIDIAN_MODULE_ID } from '../../library/library-card/library-card.constants'
import { ObsidianVaults } from '../../library/obsidian-vaults'
import { Page } from '../../ui/layout'
import { DESCRIPTION } from './obsidian-screen.constants'

/** Stylistic for Obsidian: the vaults Obsidian lists, and adding Stylistic to each or removing it. */
export function ObsidianScreen() {
  return (
    <Page title="Stylistic for Obsidian" description={DESCRIPTION}>
      <ObsidianVaults moduleId={OBSIDIAN_MODULE_ID} />
    </Page>
  )
}
