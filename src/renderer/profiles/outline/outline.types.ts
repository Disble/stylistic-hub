/** One heading of a profile, as the section index lists it. */
export interface OutlineItem {
  /** Stable within one text: where the heading is. */
  id: string
  /** The heading as written in the Markdown. */
  heading: string
  /** The heading as the index shows it. */
  title: string
  /** 1 for a `##` heading, 2 for a `###` heading. */
  level: 1 | 2
  /** Zero-based line of the heading. */
  line: number
  /** Non-empty lines under the heading before the next heading. */
  rules: number
}
