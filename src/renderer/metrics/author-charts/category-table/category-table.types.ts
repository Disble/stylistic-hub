import type { ObservabilityAuthor } from '../../../../shared/bridge'

/** One category of the record, as the table lists it. */
export type AuthorCategory = ObservabilityAuthor['categories'][number]

/** What the table needs: the categories, the most suggestions first. */
export interface CategoryTableProps {
  categories: AuthorCategory[]
}
