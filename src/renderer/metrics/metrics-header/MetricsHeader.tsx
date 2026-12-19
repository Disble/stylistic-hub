import { Dropdown, Field, Input, Option } from '@fluentui/react-components'
import { rowName } from '../metrics-breakdown'
import { ButtonGroup } from '../../ui/button-group'
import { PERIOD_OPTIONS, useStyles } from './metrics-header.constants'
import type { MetricsHeaderProps } from './metrics-header.types'

/** The band over Metrics or Progress: its title and purpose, the period buttons and the document filter. */
export function MetricsHeader({ title, description, documents, ...filter }: MetricsHeaderProps) {
  const { period, onPeriod, days, onDay, documentKey, onDocument } = filter
  const styles = useStyles()
  return (
    <header className={styles.band}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
      </div>
      <div className={styles.controls}>
        <div className={styles.control}>
          Period
          <ButtonGroup
            aria-label="Period"
            size="large"
            options={PERIOD_OPTIONS}
            value={period}
            onChange={onPeriod}
          />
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
