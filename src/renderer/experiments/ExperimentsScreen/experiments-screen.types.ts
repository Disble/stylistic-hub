/** What the Experiments screen needs: the experiment it opens on, when another screen just started one in the hub. */
export interface ExperimentsScreenProps {
  /** The experiment to open at once, instead of the list of experiments. */
  initialId?: string
}

/** Where the author is among the Experiments screens. */
export type View =
  | { kind: 'list' }
  | { kind: 'page'; id: string }
  | { kind: 'canvas'; id: string }
  | { kind: 'report'; id: string }
  | { kind: 'tests'; id: string }
  | { kind: 'result'; id: string; testId: string; part: number | 'all' }
  | { kind: 'analysis'; id: string; suggestion: boolean; testId?: string }
