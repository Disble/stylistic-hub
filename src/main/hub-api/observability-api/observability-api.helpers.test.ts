import { describe, expect, it } from 'vitest'
import { withQuery } from './observability-api.helpers'

describe('withQuery', () => {
  it('appends the given values in order, encoded', () => {
    expect(withQuery('/p', { a: 'x y', b: 3, c: 0 })).toBe('/p?a=x+y&b=3&c=0')
  })

  it('leaves out a value that is undefined', () => {
    expect(withQuery('/p', { a: undefined, b: 'x' })).toBe('/p?b=x')
  })

  it('adds no question mark when nothing is left', () => {
    expect(withQuery('/p', { a: undefined })).toBe('/p')
  })
})
