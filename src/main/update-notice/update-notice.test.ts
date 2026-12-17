import { describe, expect, it, vi } from 'vitest'
import { createUpdateNotifier, trayLook } from './update-notice'

describe('trayLook', () => {
  it('keeps the plain icon and tooltip until the hub update waits for a restart', () => {
    for (const update of [
      undefined,
      { state: 'up-to-date' },
      { state: 'downloading', version: '2.0.0' }
    ] as const)
      expect(trayLook(update)).toEqual({ updateIcon: false, tooltip: 'Stylistic Hub' })
  })

  it('shows the update icon and says which version to restart into once the update is ready', () => {
    expect(trayLook({ state: 'ready', version: '2.0.0' })).toEqual({
      updateIcon: true,
      tooltip: 'Stylistic Hub: update ready, restart to install 2.0.0'
    })
  })
})

describe('createUpdateNotifier', () => {
  const setup = (supported = true) => {
    const notify = vi.fn()
    const showWindow = vi.fn()
    return {
      notify,
      showWindow,
      notice: createUpdateNotifier({ supported: () => supported, notify, showWindow })
    }
  }

  it('notifies once per version, however many times the status changes', () => {
    const { notify, notice } = setup()

    notice({ state: 'downloading', version: '2.0.0' })
    notice({ state: 'ready', version: '2.0.0' })
    notice({ state: 'ready', version: '2.0.0' })
    notice({ state: 'ready', version: '2.1.0' })

    expect(notify).toHaveBeenCalledTimes(2)
    expect(notify).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        title: 'Stylistic Hub 2.0.0 is ready',
        body: 'Restart the hub to install it.'
      })
    )
    expect(notify).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ title: 'Stylistic Hub 2.1.0 is ready' })
    )
  })

  it('shows nothing where the system does not support notifications', () => {
    const { notify, notice } = setup(false)

    notice({ state: 'ready', version: '2.0.0' })

    expect(notify).not.toHaveBeenCalled()
  })

  it('shows the hub window when the notification is clicked', () => {
    const { notify, showWindow, notice } = setup()
    notice({ state: 'ready', version: '2.0.0' })

    notify.mock.calls[0]?.[0].onClick()

    expect(showWindow).toHaveBeenCalledOnce()
  })
})
