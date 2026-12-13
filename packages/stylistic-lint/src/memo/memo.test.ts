import { describe, expect, it } from 'vitest'
import { memoize } from './memo.js'

describe('memoize', () => {
  it('computes each key once', () => {
    const calls: string[] = []
    const upper = memoize((key) => {
      calls.push(key)
      return key.toUpperCase()
    }, 10)
    expect([upper('a'), upper('b'), upper('a')]).toEqual(['A', 'B', 'A'])
    expect(calls).toEqual(['a', 'b'])
  })

  it('caches falsy values', () => {
    let calls = 0
    const no = memoize(() => {
      calls += 1
      return false
    }, 10)
    expect([no('x'), no('x')]).toEqual([false, false])
    expect(calls).toBe(1)
  })

  it('clears the cache once it holds max entries, and still gives the same values', () => {
    const calls: string[] = []
    const length = memoize((key) => {
      calls.push(key)
      return key.length
    }, 2)
    expect([length('a'), length('bb'), length('ccc'), length('a')]).toEqual([1, 2, 3, 1])
    // 'ccc' found the cache full and cleared it, so 'a' was computed again.
    expect(calls).toEqual(['a', 'bb', 'ccc', 'a'])
  })
})
