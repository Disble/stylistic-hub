import {
  Button,
  Dropdown,
  Field,
  Input,
  Option,
  Popover,
  PopoverSurface,
  PopoverTrigger
} from '@fluentui/react-components'
import { Dismiss12Regular } from '@fluentui/react-icons'
import { useState } from 'react'
import { customRange, type CustomDays } from '../../period'
import { FIELDS, NUMBER_FIELDS, NUMBER_UNITS, useStyles } from './explore-filters.constants'
import { PlusIcon } from './plus-icon'
import { chipText, choicesFor, makeChip, withChip } from './explore-filters.helpers'
import type { ExploreFiltersProps, FilterField } from './explore-filters.types'

/**
 * The filters of a list: one removable chip for each (field, how it reads, value), and Add filter, which opens a
 * small form to pick a field the list can be filtered by and its value. A field already filtered is replaced.
 */
export function ExploreFilters({ fields, chips, options, now, onChange }: ExploreFiltersProps) {
  const styles = useStyles()
  const [open, setOpen] = useState(false)
  const [field, setField] = useState<FilterField>()
  const [value, setValue] = useState('')
  const [days, setDays] = useState<CustomDays>({ from: '', to: '' })
  const typed = !!field && NUMBER_FIELDS.includes(field)
  const custom = field === 'period' && value === 'Custom'
  const ready = typed
    ? /^[1-9]\d*$/.test(value)
    : custom
      ? customRange(days.from, days.to) !== undefined
      : value !== ''
  const choices = field ? choicesFor(field, options) : []

  return (
    <div className={styles.row}>
      {chips.map((chip) => {
        const text = chipText(chip, options, now)
        return (
          <span key={chip.field} className={styles.chip}>
            <span className={styles.field}>{text.field}</span>
            <span className={styles.op}>{text.op}</span>
            <span className={styles.value}>{text.value}</span>
            <button
              type="button"
              className={styles.remove}
              aria-label={`Remove filter ${text.field} ${text.op} ${text.value}`}
              onClick={() => onChange(chips.filter((entry) => entry.field !== chip.field))}
            >
              <Dismiss12Regular />
            </button>
          </span>
        )
      })}
      <Popover
        open={open}
        positioning="below-start"
        onOpenChange={(_event, data) => {
          setOpen(data.open)
          if (data.open) {
            setField(undefined)
            setValue('')
            setDays({ from: '', to: '' })
          }
        }}
      >
        <PopoverTrigger disableButtonEnhancement>
          <Button appearance="outline" className={styles.add} icon={<PlusIcon />}>
            Add filter
          </Button>
        </PopoverTrigger>
        <PopoverSurface>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault()
              if (!field || !ready) return
              onChange(withChip(chips, makeChip(field, value, now, days), fields))
              setOpen(false)
            }}
          >
            <Field label="Field">
              <Dropdown
                value={field ? FIELDS[field].label : ''}
                selectedOptions={field ? [field] : []}
                onOptionSelect={(_event, data) => {
                  setField(data.optionValue as FilterField)
                  setValue('')
                }}
              >
                {fields.map((entry) => (
                  <Option key={entry} value={entry}>
                    {FIELDS[entry].label}
                  </Option>
                ))}
              </Dropdown>
            </Field>
            {field && typed && (
              <Field label={NUMBER_UNITS[field] ?? ''}>
                <Input
                  type="number"
                  min={1}
                  value={value}
                  onChange={(_event, data) => setValue(data.value)}
                />
              </Field>
            )}
            {field && !typed && (
              <Field label="Value">
                <Dropdown
                  value={choices.find((choice) => choice.value === value)?.label ?? ''}
                  selectedOptions={value ? [value] : []}
                  onOptionSelect={(_event, data) => setValue(data.optionValue ?? '')}
                >
                  {choices.map((choice) => (
                    <Option key={choice.value} value={choice.value}>
                      {choice.label}
                    </Option>
                  ))}
                </Dropdown>
              </Field>
            )}
            {custom &&
              (['from', 'to'] as const).map((which) => (
                <Field key={which} label={which === 'from' ? 'From' : 'To'}>
                  <Input
                    type="date"
                    value={days[which]}
                    onChange={(_event, data) => setDays({ ...days, [which]: data.value })}
                  />
                </Field>
              ))}
            <div className={styles.actions}>
              <Button type="submit" appearance="primary" disabled={!field || !ready}>
                Add
              </Button>
            </div>
          </form>
        </PopoverSurface>
      </Popover>
    </div>
  )
}
