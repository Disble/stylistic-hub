import { useMemo } from 'react'
import { CanvasCardView, TestFallbackCard } from '../canvas-card'
import { CanvasLinks } from '../canvas-links'
import { boundsOf, CanvasSurface } from '../canvas-surface'
import { HOW_TO_MOVE, FALLBACK_HEIGHT, FALLBACK_WIDTH, useStyles } from './canvas-screen.constants'
import { fallbackPlacesOf, rowLabelsOf } from './canvas-screen.helpers'
import type { StepCanvasProps } from './canvas-screen.types'
import { EmptyCanvas } from './EmptyCanvas'

/**
 * The canvas view of the tests step: the cards its agent placed, on a surface the user pans and zooms, and a
 * display-only card for each test the agent placed no card for, so every test of the experiment is on the canvas. The
 * tests and cards are read by the page, which reads them again every few seconds while this view is open, so a card
 * the agent places appears by itself and a test the user starts shows its progress on its cards. Its frame gives the
 * surface a responsive height of its own, because the step that embeds it sizes its children by content.
 */
export function StepCanvas({ tests, cards, context, commenting, onSelect }: StepCanvasProps) {
  const styles = useStyles()
  const labels = useMemo(() => rowLabelsOf(cards, tests), [cards, tests])
  const fallbacks = useMemo(() => fallbackPlacesOf(tests, cards), [tests, cards])
  // The labels sit above their rows, so the view that fits the cards shows them too.
  const bounds = useMemo(
    () =>
      boundsOf([
        ...cards,
        ...fallbacks.map(({ x, y }) => ({ x, y, w: FALLBACK_WIDTH, h: FALLBACK_HEIGHT })),
        ...labels.map(({ x, y }) => ({ x, y, w: 1, h: 1 }))
      ]),
    [cards, fallbacks, labels]
  )
  const empty = cards.length === 0 && fallbacks.length === 0
  return (
    <div className={styles.canvas}>
      {!empty && <p className={styles.hint}>{HOW_TO_MOVE}</p>}
      <CanvasSurface bounds={bounds} empty={empty && <EmptyCanvas />}>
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
            context={context}
            selected={commenting === card.id}
            onSelect={(open) => onSelect(card.id, open)}
          />
        ))}
        {fallbacks.map(({ test, number, x, y }) => (
          <TestFallbackCard
            key={test.id}
            test={test}
            number={number}
            starting={context.starting}
            x={x}
            y={y}
            width={FALLBACK_WIDTH}
          />
        ))}
      </CanvasSurface>
    </div>
  )
}
