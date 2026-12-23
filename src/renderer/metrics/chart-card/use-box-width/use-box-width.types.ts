import type { RefObject } from 'react'

/** A box to watch, and its width in whole pixels: none until the box was first measured. */
export type BoxWidth<T extends HTMLElement> = [ref: RefObject<T | null>, width: number | undefined]
