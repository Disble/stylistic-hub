import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { moduleToken } from './module-token'

describe('moduleToken', () => {
  it('is the HMAC-SHA256 of `module:<id>` keyed by the hub token, different per module and per hub token', () => {
    const expected = createHmac('sha256', 'hub-token').update('module:stylistic-obsidian').digest('hex')

    expect(moduleToken('hub-token', 'stylistic-obsidian')).toBe(expected)
    expect(moduleToken('hub-token', 'other-module')).not.toBe(expected)
    expect(moduleToken('another-hub-token', 'stylistic-obsidian')).not.toBe(expected)
  })
})
