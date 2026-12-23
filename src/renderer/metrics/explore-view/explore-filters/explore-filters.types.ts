import type { ObservabilityBreakdownRow, ObservabilityFilter } from '../../../../shared/bridge'
import type { PeriodRange } from '../../period'

/** What a filter can narrow a list by. */
export type FilterField =
  | 'period'
  | 'document'
  | 'step'
  | 'model'
  | 'promptVersion'
  | 'case'
  | 'category'
  | 'severity'
  | 'decision'
  | 'duration'
  | 'rejected'
  | 'analysis'

/** The fields whose values are the rows of a breakdown. */
export type OptionField = 'document' | 'step' | 'model' | 'promptVersion'

/** One filter the author applied: a period with its range, any other field with the value it must have. */
export type FilterChip =
  { field: 'period'; range: PeriodRange } | { field: Exclude<FilterField, 'period'>; value: string }

/** A chip in words: `Step` `is` `Correction`. */
export interface ChipText {
  field: string
  op: string
  value: string
}

/** The values the record has for each field that takes one of its rows, from a breakdown over the whole record. */
export type FilterOptions = Partial<Record<OptionField, ObservabilityBreakdownRow[]>>

/** One value a field can be given. */
export interface FilterChoice {
  value: string
  label: string
}

/** What the chips of a list ask of the hub, beside the paging, the sort and the search. */
export interface ChipsQuery extends ObservabilityFilter {
  minDurationMs?: number | undefined
  minRejected?: number | undefined
  decision?: 'accept' | 'reject' | 'none' | undefined
}

/** What the filter row needs from the view. */
export interface ExploreFiltersProps {
  /** The fields the list being shown can be filtered by, in the order the author is offered them. */
  fields: FilterField[]
  chips: FilterChip[]
  options: FilterOptions
  /** When the screen opened: a period is named from it. */
  now: Date
  onChange: (chips: FilterChip[]) => void
}
