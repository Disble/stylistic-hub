import { Link, mergeClasses } from '@fluentui/react-components'
import { Fragment } from 'react'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { AgentPill } from '../../settings/agent-pill'
import { useAgentConnection } from '../../settings/use-agent-connection'
import { useStyles } from './dataset-header.constants'
import type { DatasetHeaderProps } from './dataset-header.types'

/** The band over a datasets screen: the breadcrumb, the title and what the screen is for, the agent's pill and an action. */
export function DatasetHeader({ crumbs, title, description, action }: DatasetHeaderProps) {
  const header = useHeaderStyles()
  const styles = useStyles()
  const connection = useAgentConnection(true)
  return (
    <header className={mergeClasses(header.band, styles.band)}>
      <div className={mergeClasses(header.heading, styles.heading)}>
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className={header.crumbs}>
            {crumbs.map((crumb, index) => (
              <Fragment key={crumb.label}>
                {index > 0 && <span aria-hidden="true"> › </span>}
                {crumb.onOpen ? (
                  <Link as="button" className={header.crumb} onClick={crumb.onOpen}>
                    {crumb.label}
                  </Link>
                ) : (
                  crumb.label
                )}
              </Fragment>
            ))}
          </nav>
        )}
        <h1 className={header.title}>{title}</h1>
        <div className={styles.description}>{description}</div>
      </div>
      {action}
      <div className={styles.pill}>
        <AgentPill connection={connection} />
      </div>
    </header>
  )
}
