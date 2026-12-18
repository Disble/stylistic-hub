import { describe, expect, it } from 'vitest'
import { hubProof } from './hub-proof'

describe('hubProof', () => {
  it('is the lowercase hex HMAC-SHA256 of "hub-proof:" and the nonce, keyed by the module token as text', () => {
    // Computed apart from the implementation: node -e createHmac('sha256','tok').update('hub-proof:' + 'ab'.repeat(16))
    expect(hubProof('tok', 'ab'.repeat(16))).toBe(
      '5547250ff7066399b214d1519c95929cd08e27f9048bca60323b66558199ac70'
    )
  })

  it('differs per module token and per nonce', () => {
    const base = hubProof('tok', 'ab'.repeat(16))

    expect(hubProof('other', 'ab'.repeat(16))).not.toBe(base)
    expect(hubProof('tok', 'cd'.repeat(16))).not.toBe(base)
  })
})
