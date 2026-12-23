// @vitest-environment happy-dom
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { loadTokenCounter, useTokenCounter } from './use-token-counter'

describe('loadTokenCounter', () => {
  it('counts tokens with the Claude encoding', async () => {
    const count = await loadTokenCounter()
    expect(count('')).toBe(0)
    expect(count('Habían muchas razones para quedarse.')).toBeGreaterThan(5)
  })
})

describe('useTokenCounter', () => {
  it('gives nothing until the tokenizer has loaded, then the counter', async () => {
    const { result } = renderHook(() => useTokenCounter())
    expect(result.current).toBeUndefined()
    await waitFor(() => expect(result.current).toBeTypeOf('function'))
  })
})
