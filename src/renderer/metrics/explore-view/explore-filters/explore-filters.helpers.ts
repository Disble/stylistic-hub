import type { ObservabilityFilter } from '../../../../shared/bridge'
import {
  customRange,
  periodLabel,
  periodRange,
  type CustomDays,
  type Period,
  type PeriodRange
} from '../../period'
import { rowName } from '../../metrics-breakdown'
import {
  CASES,
  CATEGORIES,
  DECISION_CHOICES,
  FIELDS,
  OPTION_FIELDS,
  PERIOD_CHOICES,
  SEVERITIES
} from './explore-filters.constants'
import type {
  ChipText,
  ChipsQuery,
  FilterChip,
  FilterChoice,
  FilterField,
  FilterOptions,
  OptionField
} from './explore-filters.types'

/** Whether a field's values are rows of a breakdown of the record. */
function isOption(field: FilterField): field is OptionField {
  return (OPTION_FIELDS as FilterField[]).includes(field)
}

/** The chips a breakdown row's filter asks for, in the order the list that shows them lists its fields. */
export function chipsFromFilter(filter: ObservabilityFilter, fields: FilterField[]): FilterChip[] {
  const chips: FilterChip[] = []
  if (filter.from || filter.to) {
    const range: PeriodRange = {
      ...(filter.from && { from: filter.from }),
      ...(filter.to && { to: filter.to })
    }
    chips.push({ field: 'period', range })
  }
  for (const field of [...OPTION_FIELDS, 'case', 'category', 'severity'] as const) {
    const value = field === 'document' ? filter.documentKey : filter[field]
    if (value) chips.push({ field, value })
  }
  const place = (chip: FilterChip) => fields.indexOf(chip.field)
  return chips.toSorted((a, b) => place(a) - place(b))
}

/**
 * The chip a field and a value make; a period is chosen by its name and covers what it does at `now`, or for Custom
 * what the two `days` give.
 */
export function makeChip(field: FilterField, value: string, now: Date, days?: CustomDays): FilterChip {
  if (field !== 'period') return { field, value } as FilterChip
  if (value === 'Custom') return { field, range: (days && customRange(days.from, days.to)) || {} }
  return { field, range: periodRange(value as Period, now) }
}

/**
 * `chips` with `chip` in the place of the one of its field, or else in the place `fields` gives its field: before the
 * first chip whose field comes later, so a chip the author adds keeps the order of the list.
 */
export function withChip(chips: FilterChip[], chip: FilterChip, fields: FilterField[]): FilterChip[] {
  if (chips.some((entry) => entry.field === chip.field))
    return chips.map((entry) => (entry.field === chip.field ? chip : entry))
  const later = chips.findIndex((entry) => fields.indexOf(entry.field) > fields.indexOf(chip.field))
  return later === -1 ? [...chips, chip] : [...chips.slice(0, later), chip, ...chips.slice(later)]
}

/** The chips whose field a list can be filtered by. */
export function chipsFor(chips: FilterChip[], fields: FilterField[]): FilterChip[] {
  return chips.filter((chip) => fields.includes(chip.field))
}

/** What a chip says: its field, how it reads, and its value as the screens name it. */
export function chipText(chip: FilterChip, options: FilterOptions, now: Date): ChipText {
  const { label, op } = FIELDS[chip.field]
  if (chip.field === 'period') return { field: label, op, value: periodLabel(chip.range, now) }
  const { field, value } = chip
  if (isOption(field)) {
    const row = options[field]?.find((entry) => entry.key === value)
    return { field: label, op, value: rowName(field, value, row?.title, row?.step) }
  }
  if (field === 'case') return { field: label, op, value: rowName('case', value) }
  if (field === 'decision')
    return {
      field: label,
      op,
      value: DECISION_CHOICES.find((choice) => choice.value === value)?.label ?? value
    }
  return { field: label, op, value: field === 'duration' ? `${value} s` : value }
}

/** The values the author can pick for a field; none for a field whose value is typed. */
export function choicesFor(field: FilterField, options: FilterOptions): FilterChoice[] {
  if (field === 'period') return PERIOD_CHOICES
  if (field === 'decision') return DECISION_CHOICES
  if (field === 'case') return CASES.map((value) => ({ value, label: rowName('case', value) }))
  if (field === 'category') return CATEGORIES.map((value) => ({ value, label: value }))
  if (field === 'severity') return SEVERITIES.map((value) => ({ value, label: value }))
  if (!isOption(field)) return []
  return (options[field] ?? []).flatMap((row) =>
    row.key === null ? [] : [{ value: row.key, label: rowName(field, row.key, row.title, row.step) }]
  )
}

/** What the chips ask of the hub. A duration is typed in seconds and asked in milliseconds. */
export function chipsQuery(chips: FilterChip[]): ChipsQuery {
  const query: ChipsQuery = {}
  for (const chip of chips) {
    if (chip.field === 'period') {
      if (chip.range.from) query.from = chip.range.from
      if (chip.range.to) query.to = chip.range.to
    } else if (chip.field === 'document') query.documentKey = chip.value
    else if (chip.field === 'case') query.case = chip.value as ChipsQuery['case']
    else if (chip.field === 'decision') query.decision = chip.value as ChipsQuery['decision']
    else if (chip.field === 'duration') query.minDurationMs = Number(chip.value) * 1000
    else if (chip.field === 'rejected') query.minRejected = Number(chip.value)
    else query[chip.field] = chip.value
  }
  return query
}
