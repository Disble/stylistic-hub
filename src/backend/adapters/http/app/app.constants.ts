/** Loopback peers, including the IPv4-mapped form Node reports on dual-stack sockets. */
export const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1']

/** Where the agents' MCP endpoint is served; under `/observability`, so its scope is `observability`. */
export const MCP_PATH = '/api/v1/observability/mcp'
