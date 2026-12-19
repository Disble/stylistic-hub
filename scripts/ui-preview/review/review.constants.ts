/** What a person can click. */
export const CONTROLS =
  'button, a[href], summary, [role=button], [role=tab], [role=combobox], [role=switch], [role=checkbox], [role=radio], [role=option], [role=menuitem]'

/** Surfaces Fluent renders into a portal outside the app root. */
export const POPUPS = '[role=listbox], [role=menu], [role=dialog], [role=alertdialog], [role=tooltip]'

/**
 * The surfaces of Fluent's popups, wherever they render, the chart's own callout included. A popup that lost its
 * theme still matches: it is the one the review must look at.
 */
export const SURFACES =
  '.fui-PopoverSurface, .fui-MenuPopover, .fui-Listbox, .fui-DialogSurface, .fui-Tooltip__content'

/** Fluent warns about its own focus tracker being disposed twice under StrictMode; it is not a defect of ours. */
export const IGNORED_CONSOLE = /Keyborg instance .* disposed incorrectly/

/** Where a covering layer is looked for, as fractions of the viewport. */
export const PROBE_POINTS = [
  [0.5, 0.5],
  [0.25, 0.25],
  [0.75, 0.25],
  [0.25, 0.75],
  [0.75, 0.75]
] as const

/** Roles that hold a value: clicked before plain buttons, because a button such as "Done" can close their panel. */
export const FIELD_ROLES = ['combobox', 'switch', 'checkbox', 'radio']
