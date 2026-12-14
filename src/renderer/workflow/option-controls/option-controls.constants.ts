import type { ComponentType } from 'react'
import type { PipelineOption } from '../../../shared/bridge'
import { ModelControl } from './model-control'
import type { OptionControlProps } from './option-controls.types'
import { TextControl } from './text-control'
import { TogglesControl } from './toggles-control'
import { UnknownControl } from './unknown-control'

/**
 * The control of each kind of option. The hub knows kinds, never steps: a step built from these kinds shows
 * up here without a hub release, and a kind from a newer server gets the `unknown` control.
 */
export const OPTION_CONTROLS: { [K in PipelineOption['kind']]: ComponentType<OptionControlProps<K>> } = {
  toggles: TogglesControl,
  model: ModelControl,
  text: TextControl,
  // Fast mode applies to every AI step, so the header shows it, never the panel of one step.
  fastMode: () => null,
  unknown: UnknownControl
}
