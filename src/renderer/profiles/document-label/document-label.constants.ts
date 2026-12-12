import type { DocumentGenre } from '../../../shared/bridge'

/** The genre as the picker names it. */
export const GENRE_NAMES: Record<DocumentGenre, string> = {
  'narrativa-literaria': 'Narrativa',
  'ensayo-academico': 'Ensayo',
  'periodismo-cultural': 'Periodismo',
  general: 'General'
}

/** English month abbreviations, so the date reads the same on every machine. */
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
