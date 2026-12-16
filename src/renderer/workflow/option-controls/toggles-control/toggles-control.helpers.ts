import type { OptionControlProps } from '../option-controls.types'

/** The switches of a toggles option: each group with its state, where each is now, where the recommended setting puts it, and whether they agree. */
export function switchesOf(option: OptionControlProps<'toggles'>['option']) {
  const rows = option.groups.map((group) => ({ ...group, on: option.value[group.id] ?? group.defaultOn }))
  const current = Object.fromEntries(rows.map((row) => [row.id, row.on]))
  const defaults = Object.fromEntries(option.groups.map((group) => [group.id, group.defaultOn]))
  return {
    rows,
    current,
    defaults,
    atDefaults: rows.every((row) => row.on === row.defaultOn)
  }
}
