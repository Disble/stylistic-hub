// @vitest-environment happy-dom
import { act, cleanup, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  EMPTY_AUTHOR,
  EMPTY_TOTALS,
  fakeHub,
  RUNNING,
  serverLifecycle,
  STARTING,
  UNREACHABLE_MESSAGE
} from '../fake-hub'
import { MetricsScreen } from '../metrics/MetricsScreen'
import { ProgressScreen } from '../progress/ProgressScreen'
import { ProfilesScreen } from '../profiles/ProfilesScreen'

afterEach(cleanup)

/**
 * Every screen that reads from the local server, with the bridge call it makes on mount and what it shows
 * once that call answers. Add a screen here when it starts reading from the server (docs/development.md).
 */
const BACKEND_SCREENS: Array<{
  name: string
  screen: ReactElement
  /** The `window.hub` areas a screen reads from the server, failing as the main process does while it is down. */
  hub: (up: () => boolean) => Parameters<typeof fakeHub>[0]
  /** What the screen shows when its data arrived. */
  loaded: () => Promise<unknown>
}> = [
  {
    name: 'Profiles',
    screen: <ProfilesScreen />,
    hub: (up) => ({
      profiles: {
        list: async () => {
          if (!up()) throw new Error(UNREACHABLE_MESSAGE)
          return [
            {
              id: 'd1',
              title: 'La casa del río',
              genre: 'general',
              profile: { markdown: '# Perfil\n', updatedAt: null }
            }
          ]
        }
      }
    }),
    loaded: () => screen.findByRole('textbox', { name: 'Profile' })
  },
  {
    name: 'Metrics',
    screen: <MetricsScreen onOpenProgress={() => undefined} />,
    hub: (up) => {
      const read = async <T,>(answer: T): Promise<T> => {
        if (!up()) throw new Error(UNREACHABLE_MESSAGE)
        return answer
      }
      return {
        observability: {
          totals: () => read(EMPTY_TOTALS),
          series: () => read([]),
          breakdown: () => read([])
        }
      }
    },
    loaded: () => screen.findByRole('heading', { level: 1, name: 'Metrics' })
  },
  {
    name: 'Progress',
    screen: <ProgressScreen onOpenMetrics={() => undefined} />,
    hub: (up) => {
      const read = async <T,>(answer: T): Promise<T> => {
        if (!up()) throw new Error(UNREACHABLE_MESSAGE)
        return answer
      }
      return { observability: { author: () => read(EMPTY_AUTHOR), breakdown: () => read([]) } }
    },
    loaded: () => screen.findByRole('heading', { level: 1, name: 'Progress' })
  }
]

describe.each(BACKEND_SCREENS)('$name, a screen that reads from the local server', (backend) => {
  it('waits while the server is not running yet, with no error, and loads once it runs', async () => {
    const lifecycle = serverLifecycle(STARTING)
    let running = false
    window.hub = fakeHub({ ...backend.hub(() => running), server: lifecycle.server })
    render(backend.screen)

    expect(await screen.findByText('Starting the hub server…')).toBeTruthy()
    expect(screen.queryByText(/Error invoking remote method/)).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()

    running = true
    act(() => lifecycle.set(RUNNING))

    expect(await backend.loaded()).toBeTruthy()
  })
})

describe('the guard', () => {
  it('covers at least the Profiles screen', () => {
    expect(BACKEND_SCREENS.map((entry) => entry.name)).toContain('Profiles')
  })
})
