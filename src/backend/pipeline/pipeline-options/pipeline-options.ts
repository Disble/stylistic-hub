import { PIPELINE_STEPS, stepById, type OptionDescriptor, type StepDescriptor } from '../pipeline-catalog'
import { OPTION_DEFAULTS } from './pipeline-options.constants'
import { OPTION_SCHEMAS, type OptionSchema } from './pipeline-options.schema'
import type { OptionWriteResult } from './pipeline-options.types'

/** The schema a value of this option must match, by the option's kind. */
export function optionSchema(option: OptionDescriptor): OptionSchema {
  return (OPTION_SCHEMAS[option.kind] as (option: OptionDescriptor) => OptionSchema)(option)
}

/** The value an option holds until someone changes it. */
export function optionDefault(option: OptionDescriptor): unknown {
  if (option.kind === 'toggles') {
    return Object.fromEntries(option.groups.map((group) => [group.id, group.defaultOn]))
  }
  return structuredClone(OPTION_DEFAULTS[option.kind])
}

/**
 * The value an option holds: the stored one when it still fits the option, else its default. A toggles
 * option keeps the default of each group nobody stored, so a group added later starts at its own default.
 */
export function optionValue(option: OptionDescriptor, stored: unknown): unknown {
  const parsed = optionSchema(option).safeParse(stored)
  if (!parsed.success) return optionDefault(option)
  return option.kind === 'toggles'
    ? { ...(optionDefault(option) as object), ...(parsed.data as object) }
    : parsed.data
}

/**
 * Checks a write of `value` to a step's option against the catalog, and returns the value as
 * parsed. It tells an unknown step and an unknown option apart from a value the option's kind
 * refuses, because the API answers them differently.
 */
export function validateOptionWrite(
  stepId: string,
  optionId: string,
  value: unknown,
  catalog: StepDescriptor[] = PIPELINE_STEPS
): OptionWriteResult {
  const step = stepById(stepId, catalog)
  if (!step) return { ok: false, error: 'unknown-step', message: `No step ${stepId}.` }
  const option = step.options.find((candidate) => candidate.id === optionId)
  if (!option) {
    return { ok: false, error: 'unknown-option', message: `Step ${stepId} has no option ${optionId}.` }
  }
  const parsed = optionSchema(option).safeParse(value)
  if (!parsed.success) {
    const reason = parsed.error.issues.map((issue) => issue.message).join(' ')
    return {
      ok: false,
      error: 'invalid-value',
      message: `Invalid value for ${stepId} ${optionId}: ${reason}`
    }
  }
  return { ok: true, value: parsed.data }
}
