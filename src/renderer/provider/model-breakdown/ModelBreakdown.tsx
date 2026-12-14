import {
  Link,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow
} from '@fluentui/react-components'
import { Section } from '../../ui/layout'
import type { ModelBreakdownProps } from './model-breakdown.types'

/** Which model and provider each AI step uses, shown when the steps do not all use the same one. */
export function ModelBreakdown({ rows, onOpenWorkflow }: ModelBreakdownProps) {
  return (
    <Section title="Your AI steps use different models">
      <Table aria-label="Model of each AI step">
        <TableHeader>
          <TableRow>
            <TableHeaderCell>Step</TableHeaderCell>
            <TableHeaderCell>Model</TableHeaderCell>
            <TableHeaderCell>Provider</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} aria-label={row.step}>
              <TableCell>{row.step}</TableCell>
              <TableCell>{row.model}</TableCell>
              <TableCell>{row.provider}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {onOpenWorkflow && (
        <div>
          <Link as="button" onClick={onOpenWorkflow}>
            Change one step in Workflow
          </Link>
        </div>
      )}
    </Section>
  )
}
