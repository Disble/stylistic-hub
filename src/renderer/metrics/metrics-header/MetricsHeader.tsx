import { Dropdown, Field, Input, Option, ToggleButton, mergeClasses } from '@fluentui/react-components'
import { rowName } from '../metrics-breakdown'
import { PERIODS } from '../period'
import { DESCRIPTION, useStyles } from './metrics-header.constants'
import type { MetricsHeaderProps } from './metrics-header.types'

/** The band over the Metrics view: its title and purpose, the period buttons and the document filter. */
export function MetricsHeader({
  period,
  onPeriod,
  days,
  onDay,
  documents,
  documentKey,
  onDocument
}: MetricsHeaderProps) {
  const styles = useStyles()
  return (
    <header className={styles.band}>
      <div className={styles.heading}>
        <h1 className={styles.title}>Metrics</h1>
        <p className={styles.description}>{DESCRIPTION}</p>
      </div>
      <div className={styles.controls}>
        <div className={styles.control}>
          Period
          <div role="group" aria-label="Period" className={styles.group}>
            {PERIODS.map((entry, index) => (
              <ToggleButton
                key={entry}
                checked={entry === period}
                onClick={() => onPeriod(entry)}
                className={mergeClasses(
                  styles.periodButton,
                  entry === period && styles.periodOn,
                  index === 0 && styles.periodFirst,
                  index === PERIODS.length - 1 && styles.periodLast
                )}
              >
                {entry}
              </ToggleButton>
            ))}
          </div>
        </div>
        {period === 'Custom' &&
          (['from', 'to'] as const).map((which) => (
            <Field
              key={which}
              label={{ children: which === 'from' ? 'From' : 'To', className: styles.fieldLabel }}
              className={styles.field}
            >
              <Input
                type="date"
                className={styles.date}
                value={days[which]}
                onChange={(_event, data) => onDay(which, data.value)}
              />
            </Field>
          ))}
        <Field label={{ children: 'Document', className: styles.fieldLabel }} className={styles.field}>
          <Dropdown
            className={styles.documents}
            value={
              documentKey
                ? rowName('document', documentKey, documents.find((row) => row.key === documentKey)?.title)
                : 'All documents'
            }
            selectedOptions={[documentKey ?? '']}
            onOptionSelect={(_event, option) => onDocument(option.optionValue || undefined)}
          >
            <Option value="">All documents</Option>
            {documents.flatMap((row) =>
              row.key === null
                ? []
                : [
                    <Option key={row.key} value={row.key}>
                      {rowName('document', row.key, row.title)}
                    </Option>
                  ]
            )}
          </Dropdown>
        </Field>
      </div>
    </header>
  )
}
