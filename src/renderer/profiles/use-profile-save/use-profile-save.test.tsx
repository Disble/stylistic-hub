// @vitest-environment happy-dom
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fakeHub } from '../../fake-hub'
import { useProfileSave } from './use-profile-save'

describe('useProfileSave', () => {
  it('saves nothing before the profile is loaded', () => {
    const save = vi.fn()
    window.hub = fakeHub({ profiles: { save } })
    const { result } = renderHook(() =>
      useProfileSave('d1', { current: { loaded: undefined, text: 'x' } }, vi.fn(), vi.fn())
    )

    act(() => result.current.save())

    expect(save).not.toHaveBeenCalled()
    expect(result.current.saving).toBe(false)
  })
})
