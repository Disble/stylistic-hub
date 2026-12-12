/** The task pane page Word opens: `<DefaultSettings><SourceLocation DefaultValue="…"/>`. */
export const TASKPANE_SOURCE = /<DefaultSettings>[\s\S]*?<SourceLocation\s+DefaultValue="([^"]+)"/

/** How a problem report says the manifest has no task pane page. */
export const NO_TASKPANE_SOURCE = 'has no task pane <SourceLocation DefaultValue="…"> in <DefaultSettings>'
