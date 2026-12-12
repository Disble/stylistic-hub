/** One status request: resolves the HTTP status code, rejects when the server cannot be reached. */
export type StatusRequest = () => Promise<number>
