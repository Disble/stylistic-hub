/** The stable codes a client can branch on; `detail` says the rest in words. */
export type ApiProblemCode =
  | 'unauthorized'
  | 'validation_failed'
  | 'not_found'
  | 'no_model'
  | 'conflict'
  | 'payload_too_large'
  | 'internal_error'
