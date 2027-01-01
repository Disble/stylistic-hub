/** The RAE sections a specialist lookup can open, shared by the tool schema and the adapter. */
export const SPECIALIST_SECTIONS = ['dpd', 'gtg', 'espanol-al-dia', 'duda-linguistica', 'noticia'] as const

/** One RAE section a specialist lookup can open. */
export type SpecialistSection = (typeof SPECIALIST_SECTIONS)[number]

/** The section an entry read opens when the caller omits one. */
export const DEFAULT_SPECIALIST_SECTION: SpecialistSection = 'dpd'
