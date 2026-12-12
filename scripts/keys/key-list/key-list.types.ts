import type { KeyList } from '../../../src/shared/signing/documents'
import type { ONLINE_KEYS } from './key-list.constants'

/** One online key as the hub sees it. */
export type KeyEntry = KeyList['keys'][number]

/** One online key's target: where its secret goes and the entry it becomes. */
export type OnlineKeyTarget = (typeof ONLINE_KEYS)[number]
