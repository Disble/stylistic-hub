// @vitest-environment happy-dom
import { FluentProvider } from '@fluentui/react-components'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { stepsOf } from '../../metrics/analysis-view'
import { stylisticTheme } from '../../theme'
import { partsOf } from '../recorded-parts'
import { datasetsHub, recordedDetail } from '../recorded-parts/recorded-parts.fixtures'
import { SuggestionPage } from './SuggestionPage'
import type { SuggestionPageProps } from './suggestion-page.types'

beforeAll(() => {
  // happy-dom cancels Web Animations on unmount and reports it; Fluent skips motion without `animate`.
  Object.defineProperty(Element.prototype, 'animate', { value: undefined, configurable: true })
})
afterEach(cleanup)

/** The line under the title when an agent alone takes the suggestion. */
const AGENT_DESCRIPTION =
  'The step that produced this suggestion, what that step received and what it answered. To test a change against it, give its reference to your agent.'
/** The line under the title when the hub can start an experiment from it. */
const EXPERIMENT_DESCRIPTION =
  'The step that produced this suggestion, what that step received and what it answered. To test a change against it, start an experiment from it.'

/** The first suggestion of the invented record, as the screens of its analysis hand it to this page. */
function page(rest: Partial<SuggestionPageProps> = {}): SuggestionPageProps {
  datasetsHub()
  const detail = recordedDetail()
  const part = partsOf(detail)[0]!
  return {
    opened: { analysisId: 'an-1', title: 'Chapter notes', moment: 'Dec 17, 19:05', day: 'Dec 17' },
    from: 'Datasets',
    part,
    suggestion: part.suggestions[0]!,
    steps: stepsOf(detail),
    onBack: vi.fn(),
    onOpenAnalysis: vi.fn(),
    ...rest
  }
}

/** Renders the page in the theme the hub gives it, so the buttons read as they show. */
function draw(props: SuggestionPageProps) {
  render(
    <FluentProvider theme={stylisticTheme}>
      <SuggestionPage {...props} />
    </FluentProvider>
  )
}

describe('SuggestionPage', () => {
  it('offers only the reference copy, primary and tall, for an agent, when no experiment can be started from it', () => {
    draw(page())

    expect(screen.queryByRole('button', { name: 'Start experiment' })).toBeNull()
    expect(screen.getByText(AGENT_DESCRIPTION)).toBeTruthy()
    expect(screen.queryByText(EXPERIMENT_DESCRIPTION)).toBeNull()
    const copy = screen.getByRole('button', { name: 'Copy reference for your agent' })
    expect(getComputedStyle(copy).height).toBe('44px')
    expect(getComputedStyle(copy).backgroundColor).toBe(stylisticTheme.colorBrandBackground)
  })

  it('keeps the experiment wording and the primary Start beside a secondary copy when an experiment can be started', () => {
    draw(page({ onStartExperiment: vi.fn() }))

    expect(screen.getByText(EXPERIMENT_DESCRIPTION)).toBeTruthy()
    expect(screen.queryByText(AGENT_DESCRIPTION)).toBeNull()
    const start = screen.getByRole('button', { name: 'Start experiment' })
    const copy = screen.getByRole('button', { name: 'Copy reference for your agent' })
    expect(getComputedStyle(start).height).toBe('32px')
    expect(getComputedStyle(start).backgroundColor).toBe(stylisticTheme.colorBrandBackground)
    expect(getComputedStyle(copy).height).toBe('32px')
    expect(getComputedStyle(copy).backgroundColor).toBe(stylisticTheme.colorNeutralBackground1)
  })
})
