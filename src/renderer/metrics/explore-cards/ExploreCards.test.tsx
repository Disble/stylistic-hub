// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ExploreCards } from './ExploreCards'

afterEach(cleanup)

describe('ExploreCards', () => {
  it('names a single analysis, model call or suggestion in the singular', () => {
    render(
      <ExploreCards counts={{ analyses: 1, requests: 1, suggestions: 1 }} filter={{}} onOpen={() => {}} />
    )

    expect(screen.getByText('analysis in this period')).toBeTruthy()
    expect(screen.getByText('model call in this period')).toBeTruthy()
    expect(screen.getByText('suggestion in this period')).toBeTruthy()
  })
})
