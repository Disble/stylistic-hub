import { Button, MessageBar, MessageBarBody } from '@fluentui/react-components'
import { useMemo, useState } from 'react'
import { DatasetHeader } from '../../datasets/dataset-header'
import { useHeaderStyles } from '../../metrics/explore-view/header-styles'
import { ServerWaiting } from '../../ui/server-waiting'
import { CanvasCardView } from '../canvas-card'
import { CanvasLinks } from '../canvas-links'
import { boundsOf, CanvasSurface } from '../canvas-surface'
import { useCanvas } from '../use-canvas'
import { useExperiment } from '../use-experiment'
import { useFinishSession } from '../use-finish-session'
import { useStartTest } from '../use-start-test'
import { WAITING, useStyles } from './canvas-screen.constants'
import { canvasMetaOf, rowLabelsOf } from './canvas-screen.helpers'
import type { CanvasScreenProps } from './canvas-screen.types'
import { EmptyCanvas } from './EmptyCanvas'

/**
 * The canvas of one experiment: the cards its agent places, on a surface the user pans and zooms. It reads the
 * experiment and its cards again every few seconds, so a card the agent places or changes appears by itself, and a
 * test the user starts from a card shows its progress on its cards.
 */
export function CanvasScreen({ id, onList, onBack, onFinished }: CanvasScreenProps) {
  const styles = useStyles()
  const header = useHeaderStyles()
  const { detail, load } = useExperiment(id, true)
  const canvas = useCanvas(id, true)
  // The card whose comment box is open: one at a time.
  const [commenting, setCommenting] = useState<string>()
  const starting = useStartTest(load.retry)
  const ending = useFinishSession(id, onFinished)
  const { cards } = canvas
  const tests = detail?.tests
  const labels = useMemo(() => (cards && tests ? rowLabelsOf(cards, tests) : []), [cards, tests])
  // The labels sit above their rows, so the view that fits the cards shows them too.
  const bounds = useMemo(
    () => cards && boundsOf([...cards, ...labels.map(({ x, y }) => ({ x, y, w: 1, h: 1 }))]),
    [cards, labels]
  )
  if (load.waiting || canvas.load.waiting) return <ServerWaiting label={WAITING} />
  const failure = load.error ?? canvas.load.error
  if (!detail || !cards)
    return (
      <div className={header.screen}>
        <DatasetHeader crumbs={[{ label: 'Experiments', onOpen: onList }]} title="Canvas" description="" />
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{failure}</MessageBarBody>
          </MessageBar>
        </div>
      </div>
    )

  const notice = canvas.error ?? starting.error ?? ending.error
  return (
    <div className={header.screen}>
      <DatasetHeader
        crumbs={[
          { label: 'Experiments', onOpen: onList },
          { label: detail.name, onOpen: onBack },
          { label: 'Tests' }
        ]}
        title={detail.name}
        description={canvasMetaOf(detail, cards.length)}
        action={
          <div className={styles.actions}>
            <Button onClick={onBack}>Back to experiment</Button>
            {detail.state === 'open' && (
              <Button appearance="primary" disabled={ending.finishing} onClick={ending.finish}>
                Finish session
              </Button>
            )}
          </div>
        }
      />
      {notice && (
        <div className={styles.notices}>
          <MessageBar intent="error">
            <MessageBarBody>{notice}</MessageBarBody>
          </MessageBar>
        </div>
      )}
      <CanvasSurface bounds={bounds} empty={cards.length === 0 && <EmptyCanvas />}>
        <CanvasLinks cards={cards} />
        {labels.map(({ testId, x, y, text }) => (
          <div key={testId} className={styles.rowLabel} style={{ left: x, top: y }}>
            {text}
          </div>
        ))}
        {cards.map((card) => (
          <CanvasCardView
            key={card.id}
            card={card}
            context={{ tests: detail.tests, starting, onChoose: canvas.choose, onComment: canvas.comment }}
            selected={commenting === card.id}
            onSelect={(open) => setCommenting(open ? card.id : undefined)}
          />
        ))}
      </CanvasSurface>
    </div>
  )
}
