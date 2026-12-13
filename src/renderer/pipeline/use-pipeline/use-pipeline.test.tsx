// @vitest-environment happy-dom
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { PipelineStep, PipelineView } from '../../../shared/bridge'
import { fakeHub } from '../../fake-hub'
import { usePipeline } from './use-pipeline'

/** The step the tests change. */
const STEP: PipelineStep = {
  id: 'correction',
  group: 'analysis',
  order: 40,
  fixed: false,
  usesModel: true,
  title: 'Style review',
  summary: '',
  description: '',
  available: true,
  model: { chosen: null, effective: 'openai/gpt', fallback: false },
  options: [{ id: 'model', kind: 'model', label: 'Model', value: null }]
}

/** The pipeline the fake server answers. */
const VIEW: PipelineView = { schemaVersion: 1, steps: [STEP], fastMode: false }

describe('usePipeline', () => {
  it('loads the pipeline once the server runs', async () => {
    window.hub = fakeHub({ pipeline: { get: async () => VIEW } })

    const { result } = renderHook(() => usePipeline())

    expect(result.current.state).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', view: VIEW }))
  })

  it('says the server is older than the pipeline when it has none', async () => {
    window.hub = fakeHub({ pipeline: { get: async () => undefined } })

    const { result } = renderHook(() => usePipeline())

    await waitFor(() => expect(result.current.state).toEqual({ status: 'absent' }))
  })

  it('replaces the saved step with the server answer', async () => {
    const saved = {
      ...STEP,
      model: { chosen: 'anthropic/claude', effective: 'anthropic/claude', fallback: false }
    }
    const setOption = vi.fn(async () => saved)
    window.hub = fakeHub({ pipeline: { get: async () => VIEW, setOption } })
    const { result } = renderHook(() => usePipeline())
    await waitFor(() => expect(result.current.state.status).toBe('ready'))

    await act(() => result.current.saveOption('correction', 'model', 'anthropic/claude'))

    expect(setOption).toHaveBeenCalledWith('correction', 'model', 'anthropic/claude')
    expect(result.current.state).toEqual({ status: 'ready', view: { ...VIEW, steps: [saved] } })
    expect(result.current.error).toBeUndefined()
  })

  it('keeps the pipeline and reports why a save failed', async () => {
    const setOption = vi.fn(async () => {
      throw new Error('The value is not valid.')
    })
    window.hub = fakeHub({ pipeline: { get: async () => VIEW, setOption } })
    const { result } = renderHook(() => usePipeline())
    await waitFor(() => expect(result.current.state.status).toBe('ready'))

    await act(() => result.current.saveOption('correction', 'model', 'bad'))

    expect(result.current.state).toEqual({ status: 'ready', view: VIEW })
    expect(result.current.error).toBe('The value is not valid.')
  })

  it('puts one model on every step and shows the pipeline the server answers', async () => {
    const after = { ...VIEW, fastMode: true }
    const useModelEverywhere = vi.fn(async () => after)
    window.hub = fakeHub({ pipeline: { get: async () => VIEW, useModelEverywhere } })
    const { result } = renderHook(() => usePipeline())
    await waitFor(() => expect(result.current.state.status).toBe('ready'))

    await act(() => result.current.setModelEverywhere('anthropic', 'claude'))

    expect(useModelEverywhere).toHaveBeenCalledWith('anthropic', 'claude')
    expect(result.current.state).toEqual({ status: 'ready', view: after })
  })

  it('reloads after setting one model when the server is older than step models', async () => {
    const get = vi.fn(async () => undefined)
    window.hub = fakeHub({ pipeline: { get, useModelEverywhere: async () => undefined } })
    const { result } = renderHook(() => usePipeline())
    await waitFor(() => expect(result.current.state).toEqual({ status: 'absent' }))

    await act(() => result.current.setModelEverywhere('anthropic', 'claude'))

    await waitFor(() => expect(get).toHaveBeenCalledTimes(2))
  })

  it('reports why setting one model everywhere failed', async () => {
    const useModelEverywhere = vi.fn(async () => {
      throw new Error('Pi does not offer that model.')
    })
    window.hub = fakeHub({ pipeline: { get: async () => VIEW, useModelEverywhere } })
    const { result } = renderHook(() => usePipeline())
    await waitFor(() => expect(result.current.state.status).toBe('ready'))

    await act(() => result.current.setModelEverywhere('anthropic', 'gone'))

    expect(result.current.error).toBe('Pi does not offer that model.')
    expect(result.current.state).toEqual({ status: 'ready', view: VIEW })
  })
})
