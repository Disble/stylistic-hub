import type { DocumentGenre } from './document-context.types'

/** Genres a document can be written in; the same list as stylistics-backend. */
export const DOCUMENT_GENRES = [
  'narrativa-literaria',
  'ensayo-academico',
  'periodismo-cultural',
  'general'
] as const

/** Genre of a document nobody has classified yet. */
export const DEFAULT_GENRE: DocumentGenre = 'general'

/** Processing configuration of a new document. */
export const DEFAULT_PROCESSING_CONFIG: Record<string, unknown> = { chunking: { mode: 'default' } }

/** Style profile a new document starts with: stylistics-backend's, plus the conventions section. */
export const INITIAL_STYLE_PROFILE = `# Perfil estilístico del documento

## PATRONES VIVOS

### Ortografía

### Gramática

### Puntuación

### Tipografía

### Léxico

### Estilo

## CONVENCIONES

## CRITERIOS DE INTERVENCIÓN
`
