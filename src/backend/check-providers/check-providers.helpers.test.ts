import type { Api, Model } from '@earendil-works/pi-ai'
import { describe, expect, it } from 'vitest'
import { pickModelPerProvider } from './check-providers.helpers'

/** A model of `provider` with the given per-token cost. */
function model(provider: string, id: string, input: number, output: number): Model<Api> {
  return { provider, id, cost: { input, output } } as unknown as Model<Api>
}

describe('pickModelPerProvider', () => {
  it('picks the cheapest model of each provider', () => {
    const picked = pickModelPerProvider(
      [model('a', 'a-big', 5, 5), model('b', 'b-only', 3, 3), model('a', 'a-small', 1, 1)],
      undefined
    )
    expect(picked.map((m) => m.id)).toEqual(['a-small', 'b-only'])
  })

  it('prefers the chosen model for its provider', () => {
    const chosen = model('a', 'a-big', 5, 5)
    const picked = pickModelPerProvider([chosen, model('a', 'a-small', 1, 1)], chosen)
    expect(picked).toEqual([chosen])
  })

  it('picks nothing when no provider is signed in', () => {
    expect(pickModelPerProvider([], undefined)).toEqual([])
  })
})
