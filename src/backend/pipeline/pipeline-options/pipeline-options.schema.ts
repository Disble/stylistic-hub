import { z, type ZodType } from 'zod'
import type { OptionDescriptor, OptionKind } from '../pipeline-catalog'
import { MODEL_REFERENCE } from './pipeline-options.constants'

/** A schema for the value of an option. */
export type OptionSchema = ZodType

/** An option of one kind, for the function that builds that kind's schema. */
type OptionOf<K extends OptionKind> = Extract<OptionDescriptor, { kind: K }>

/** One zod schema for each option kind: the closed set the renderer and the validation share. */
export const OPTION_SCHEMAS: { [K in OptionKind]: (option: OptionOf<K>) => OptionSchema } = {
  toggles: (option) => {
    const known = new Set(option.groups.map((group) => group.id))
    return z
      .record(z.string(), z.boolean())
      .refine((toggles) => Object.keys(toggles).every((id) => known.has(id)), 'Unknown group of checks.')
  },
  model: () => z.string().regex(MODEL_REFERENCE, 'Expected provider/id.').nullable(),
  text: (option) => z.string().max(option.maxLength),
  fastMode: () => z.boolean()
}
