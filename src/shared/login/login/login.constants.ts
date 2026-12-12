/** How long a new sign-in waits for the one it replaces to let go of what it holds, such as a local port. */
export const REPLACE_WAIT_MS = 3000

/** How long a device code keeps a login alive beyond its own expiry. */
export const DEVICE_CODE_GRACE_MS = 60_000
