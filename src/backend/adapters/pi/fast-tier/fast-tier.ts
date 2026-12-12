import type { Api, Model } from '@earendil-works/pi-ai'
import { FAST_RULES } from './fast-tier.constants'
import type { FastTier } from './fast-tier.types'

/**
 * The change that asks for the provider's faster tier for `model`, or nothing when it has none (then the
 * request goes out as it is). The rules are `FAST_RULES`.
 */
export function fastTierOf(model: Model<Api>): FastTier | undefined {
  const rule = Object.hasOwn(FAST_RULES, model.provider) ? FAST_RULES[model.provider] : undefined
  if (!rule || (rule.api !== undefined && rule.api !== model.api) || !rule.models.test(model.id))
    return undefined
  return rule.tier
}

/** What the fast mode switch tells the user about the chosen model: its `provider/id`, and whether it has a faster tier. */
export function fastSupportOf(model: Model<Api> | undefined): { supported: boolean; model: string | null } {
  if (!model) return { supported: false, model: null }
  return { supported: fastTierOf(model) !== undefined, model: `${model.provider}/${model.id}` }
}
