/** One operating system notification the hub asks for. */
interface UpdateNote {
  title: string
  body: string
  /** Runs when the user clicks the notification. */
  onClick: () => void
}

/** The Electron pieces the notifier uses, injected so it runs without Electron. */
export interface UpdateNotifierDeps {
  /** Whether the system shows notifications (Electron's `Notification.isSupported`). */
  supported: () => boolean
  /** Shows one notification. */
  notify: (note: UpdateNote) => void
  /** Brings the hub window to the front. */
  showWindow: () => void
}
