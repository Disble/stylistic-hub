import { Badge, Button } from '@fluentui/react-components'
import type { LibraryComponent } from '../../../shared/bridge'
import type { Screen } from '../../hub-state'
import { OBSIDIAN_MODULE_ID } from '../../library/library-card/library-card.constants'
import { iconOf, installedText, nameOf, stateOf } from '../../library/library-card/library-card.helpers'
import { ComponentCard } from '../../ui/component-card'
import { ComponentIcon } from '../../ui/component-icon'

/** A module on this computer, named and badged as in the Library, and the screen that manages it. */
export function ModuleCard({
  module,
  catalog,
  onOpen
}: {
  module: LibraryComponent
  /** A catalog check succeeded, so whether the module is up to date is known. */
  catalog: boolean
  onOpen: (screen: Screen) => void
}) {
  const { title, description } = nameOf(module)
  const state = stateOf(module, catalog)
  return (
    <ComponentCard
      title={title}
      {...(description && { caption: description })}
      icon={<ComponentIcon of={iconOf(module)} />}
      badge={
        <Badge appearance="tint" color={state.color}>
          {state.label}
        </Badge>
      }
      details={[{ term: 'Version', value: installedText(module), mono: module.installed !== null }]}
      action={
        module.id === OBSIDIAN_MODULE_ID ? (
          <Button onClick={() => onOpen('obsidian')}>Manage Obsidian</Button>
        ) : (
          <Button onClick={() => onOpen('library')}>Open Library</Button>
        )
      }
    />
  )
}
