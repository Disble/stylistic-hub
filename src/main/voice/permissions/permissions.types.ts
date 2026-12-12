/** The hub's own window: the only page that may use the microphone. */
export interface OwnPage {
  /** `webContents.id` of the hub window. */
  contentsId: number
  /** The address the window loaded: the dev server, or the packaged renderer's `file:` URL. */
  url: string
}

/** What a permission request or check says about who is asking and for what. */
export interface PermissionDetails {
  requestingUrl?: string
  isMainFrame?: boolean
  /** On a request: every kind of media asked for. */
  mediaTypes?: string[]
  /** On a check: the kind of media asked about. */
  mediaType?: string
}
