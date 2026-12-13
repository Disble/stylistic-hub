import type { Api, Model } from '@earendil-works/pi-ai'

/**
 * What asking a provider for its faster tier changes in one request: a stream option Pi itself
 * understands, or a rewrite of the payload Pi is about to send (`onPayload`).
 */
export type FastTier =
  { serviceTier: 'priority' } | { onPayload: (payload: unknown, model: Model<Api>) => unknown }

/** One provider's faster tier: the Pi API it applies to (any when absent), the model ids that have it, and the change. */
export interface FastRule {
  api?: Api
  models: RegExp
  tier: FastTier
}
