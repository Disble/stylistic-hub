/** Heading of the profile's living-patterns section. */
export const CORRECTION_PATTERNS_SECTION_HEADING = '## PATRONES VIVOS'
/** Start of any top-level section. */
export const TOP_LEVEL_SECTION_PATTERN = /^##\s+/gm
/** One word, letters or digits, with inner apostrophes or hyphens. */
export const WORD_PATTERN = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu

/** Below this many words the living patterns are in the green zone. */
export const PROFILE_WORD_COUNT_MIN = 550
/** Above this many words they are in the red zone and must be compacted. */
export const PROFILE_WORD_COUNT_MAX = 800
