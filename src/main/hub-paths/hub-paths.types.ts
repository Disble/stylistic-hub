/** Where the hub keeps its state, all under Electron's per-user `userData` folder. */
export interface HubPaths {
  /** Pi's agent directory: `auth.json`, `models.json` and settings. */
  piDir: string
  /** The single embedded SQLite database. */
  database: string
  /** Local CA and the localhost certificate used to serve the task pane. */
  certificates: string
  /** This install's hub token, the secret the task pane presents to the API. */
  token: string
  /** The token for agents that read the observability record, derived from the hub token; their configuration reads this file. */
  agentToken: string
  /** The CA certificate the backend writes, the one Windows is asked to trust. */
  caCert: string
  /** The localhost leaf certificate the backend writes, pinned by health checks only. */
  leafCert: string
  /** The speech models Pi's voice input runs on, one folder each; downloaded on first use, never bundled. */
  voiceModels: string
  /** The Java runtime and LanguageTool for the static checks, one folder per pinned pair; downloaded at launch, never bundled. */
  languageTool: string
  /** The user's choice of starting the hub with Windows, from the Settings screen. */
  startup: string
  /** The user's optional Exa key for web searches; absent until they save one. */
  exaKey: string
}
