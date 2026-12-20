/** Where the author is among the Experiments screens. */
export type View =
  | { kind: 'list' }
  | { kind: 'page'; id: string }
  | { kind: 'canvas'; id: string }
  | { kind: 'report'; id: string }
  | { kind: 'tests'; id: string }
  | { kind: 'result'; id: string; testId: string; part: number | 'all' }
  | { kind: 'analysis'; id: string; suggestion: boolean }
