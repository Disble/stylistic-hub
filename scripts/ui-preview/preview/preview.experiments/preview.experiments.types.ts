/**
 * The scenes of `exp=<scene>`: the list, or the page of the first experiment with its tests in a state and its Step 2
 * List and Canvas views over its cards (`canvas`: two finished tests, every kind of card; `canvas-empty`: none), or,
 * with the experiment closed, its
 * page with the Results step filled inline (`closed`, and `report` as its alias), the list of its tests and the result
 * screens of one test. `start-suggestion`, `start-dialog` and `started`
 * walk the hub's own start from a dataset: the suggestion screen, its naming dialog, and the experiment page it opens.
 * `planned-changes` is mockup 6d: an experiment with its question and one planned test of three changes over two prompts.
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
  | 'span-planned'
  | 'span-result'
  | 'start-suggestion'
  | 'start-dialog'
  | 'started'
  | 'planned-changes'
