/** Why a write to a step's option is refused; the API maps the first two to 404 and the last to 422. */
type OptionWriteError = 'unknown-step' | 'unknown-option' | 'invalid-value'

/** The outcome of checking a write: the value as parsed, or why it is refused. */
export type OptionWriteResult =
  { ok: true; value: unknown } | { ok: false; error: OptionWriteError; message: string }
