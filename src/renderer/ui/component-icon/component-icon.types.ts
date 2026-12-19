/** Which icon a component shows: by its kind, or by the app a module lives in. */
export type ComponentIconKind = 'server' | 'hub' | 'word' | 'obsidian' | 'module'

/** What the icon of a component needs. */
export interface ComponentIconProps {
  of: ComponentIconKind
}
