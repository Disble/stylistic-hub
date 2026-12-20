/**
 * The scenes of `exp=<scene>`: the list, or the page of the first experiment with its tests in a state and cards on its
 * canvas (`canvas`: two finished tests, every kind of card; `canvas-empty`: none).
 */
export type ExperimentsScene =
  'list' | 'planned' | 'running' | 'done' | 'failed' | 'closed' | 'canvas' | 'canvas-empty'
