/**
 * The scenes of `exp=<scene>`: the list, or the page of the first experiment with its tests in a state and cards on its
 * canvas (`canvas`: two finished tests, every kind of card; `canvas-empty`: none), or, with the experiment closed, its final
 * report, the list of its tests and the result screens of one test. `start-suggestion`, `start-dialog` and `started`
 * walk the hub's own start from a dataset: the suggestion screen, its naming dialog, and the experiment page it opens.
 */
export type ExperimentsScene =
  | 'list'
  | 'planned'
  | 'running'
  | 'done'
  | 'failed'
  | 'closed'
  | 'canvas'
  | 'canvas-empty'
  | 'report'
  | 'tests'
  | 'result'
  | 'result-text'
  | 'result-step'
  | 'result-all'
  | 'start-suggestion'
  | 'start-dialog'
  | 'started'
