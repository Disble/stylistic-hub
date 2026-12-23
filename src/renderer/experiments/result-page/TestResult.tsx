import { isSpanTest } from '../test-verdict'
import { PartResult } from './PartResult'
import type { TestResultProps } from './result-page.types'
import { SpanResult } from './SpanResult'

/** A finished test: a test of one recorded step opens its own screen, and a test of parts is read against the record. */
export function TestResult({ experiment, test, part, nav }: TestResultProps) {
  if (isSpanTest(test)) return <SpanResult experiment={experiment} test={test} nav={nav} />
  return <PartResult experiment={experiment} test={test} part={part} nav={nav} />
}
