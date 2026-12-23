/** A step of the analysis preview as the mockup writes it: the step, its part (counted from 1, 0 for none), when it began and how long it took in seconds. */
export type StepSample = [step: string, part: number, from: number, seconds: number]

/** What a model call of the preview used and made, as the mockup writes it: input, cache-read and output tokens in thousands, cost, suggestions made. */
export type CallFigures = [input: number, cache: number, output: number, cost: number, made: number]

/** One suggestion of the preview as the mockup writes it: the case, what the author decided, the text it replaces, its replacement and why. */
export type SuggestionText = [
  kind: 'error' | 'mejora' | 'variante',
  decision: 'accept' | 'reject' | null,
  from: string,
  to: string,
  why: string
]
