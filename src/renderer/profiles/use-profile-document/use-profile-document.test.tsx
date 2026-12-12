// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fakeHub } from '../../fake-hub'
import { useProfileDocument } from './use-profile-document'

describe('useProfileDocument', () => {
  it('has nothing to keep, revert or save before the profile is loaded', () => {
    const save = vi.fn()
    window.hub = fakeHub({ profiles: { get: () => new Promise(() => undefined), save } })
    const { result } = renderHook(() => useProfileDocument('d1', vi.fn()))

    act(() => {
      result.current.keepBoth()
      result.current.revert()
      result.current.save()
    })

    expect(result.current).toMatchObject({
      loaded: undefined,
      text: '',
      dirty: false,
      saved: false,
      merge: undefined
    })
    expect(save).not.toHaveBeenCalled()
  })
})
