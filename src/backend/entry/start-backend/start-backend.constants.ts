/** How long availability waits for Pi's sign-in checks before answering without models; plugins hide the entry until it answers. */
export const AVAILABILITY_TIMEOUT_MS = 3_000

/** The loopback addresses every listener binds: `localhost` may resolve to either. */
export const LOOPBACK_ADDRESSES = ['127.0.0.1', '::1']

/** The one address the local access listens on, and the only one its plugin uses. */
export const LOCAL_ADDRESS = '127.0.0.1'
