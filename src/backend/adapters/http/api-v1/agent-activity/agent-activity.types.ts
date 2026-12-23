/** What the hub knows of its agents: when the latest one called the MCP endpoint. */
export interface AgentActivity {
  /** Notes that an authenticated request just arrived. */
  record(): void
  /** The instant of the latest request since the backend started, or null when there was none. */
  lastRequestAt(): string | null
}
