import type { Layer } from '../finding/index.js'

/** Every layer, in priority order: when two findings overlap, the earlier layer wins. */
export const ALL_LAYERS: readonly Layer[] = ['lexical', 'context', 'style']
