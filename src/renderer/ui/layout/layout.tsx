import { mergeClasses, Text } from '@fluentui/react-components'
import type { ReactNode } from 'react'
import { useStyles } from './layout.constants'
import type { Detail } from './layout.types'

/** A screen: its `h1`, what it is for, and the actions that apply to all of it. */
export function Page({
  title,
  description,
  meta,
  actions,
  children
}: {
  title: string
  description?: ReactNode
  /** A short status line under the description, such as a version. */
  meta?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  const styles = useStyles()
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
          {meta && (
            <Text size={200} className={styles.caption}>
              {meta}
            </Text>
          )}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
      {children}
    </div>
  )
}

/** A titled group of a screen, with an optional caption under its `h2`. */
export function Section({
  title,
  caption,
  captionTone = 'subtle',
  actions,
  label,
  children
}: {
  title: string
  caption?: ReactNode
  /** The colour of the caption: light gray, or the darker one the datasets and experiments cards draw. */
  captionTone?: 'subtle' | 'plain'
  actions?: ReactNode
  /** Names the section for assistive technology when its title alone is ambiguous. */
  label?: string
  children: ReactNode
}) {
  const styles = useStyles()
  return (
    <section className={styles.section} aria-label={label ?? title}>
      <div className={styles.sectionHeading}>
        <div>
          <h2 className={styles.sectionTitle}>{title}</h2>
          {caption && (
            <Text
              size={200}
              className={mergeClasses(styles.caption, captionTone === 'plain' && styles.captionPlain)}
            >
              {caption}
            </Text>
          )}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

/** A white surface on the screen, as the canvas draws its cards. */
export function Surface({
  as: Tag = 'div',
  size = 'medium',
  label,
  className,
  children
}: {
  as?: 'div' | 'article' | 'aside'
  /** 20px of padding over a 14px gap, or 16px over 20px with 12px as the datasets and experiments cards draw it. */
  size?: 'medium' | 'small'
  label?: string
  className?: string
  children: ReactNode
}) {
  const styles = useStyles()
  return (
    <Tag
      aria-label={label}
      className={mergeClasses(styles.surface, size === 'small' && styles.surfaceSmall, className)}
    >
      {children}
    </Tag>
  )
}

/** A list of facts, term on the left and value on the right. */
export function Details({
  items,
  size = 'small',
  gap,
  tabular
}: {
  items: Detail[]
  /** 12px with light gray terms, or 14px with the darker terms of a mockup card. */
  size?: 'small' | 'medium'
  /** The space between two facts in pixels. */
  gap?: number
  /** Sets the figures of the values in tabular numbers, so they line up down the column. */
  tabular?: boolean
}) {
  const styles = useStyles()
  const medium = size === 'medium'
  return (
    <dl
      className={mergeClasses(styles.details, medium && styles.detailsMedium, tabular && styles.tabular)}
      style={gap === undefined ? undefined : { rowGap: gap }}
    >
      {items.map(({ term, value, mono }) => (
        <div key={term} style={{ display: 'contents' }}>
          <dt className={mergeClasses(styles.term, medium && styles.termPlain)}>{term}</dt>
          <dd className={mergeClasses(styles.value, mono && styles.mono)}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
