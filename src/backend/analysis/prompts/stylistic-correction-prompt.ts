// Adapted from stylistics-backend@8165af5 (src/mastra); the hub owns this text since the MVP.
/**
 * Shares the stable editorial prompt fragments reused by stylistic workflow
 * steps that emit the canonical structured correction payload.
 */
import { FICTION_EDITORIAL_FRAME, GENRE_RULES } from './prompt-sections'
import type { PromptGenre } from '../schemas'

/** Restores the compact prompt prelude that existed before prompt inflation. */
export function buildPromptIntroduction(genero: PromptGenre) {
  const sections: string[] = []

  if (genero === 'narrativa-literaria') {
    sections.push(FICTION_EDITORIAL_FRAME)
  }

  const genreRules = GENRE_RULES[genero]

  if (genreRules) {
    sections.push(genreRules)
  }

  return sections.length > 0 ? `${sections.join('\n\n')}\n\n` : ''
}

/** Keeps the resolved profile inline so the agent never needs extra reads. */
export function buildAuthorProfileSection(authorProfile?: string | null) {
  return authorProfile
    ? `<perfil-autor>
Perfil del documento. Úsalo como indican tus instrucciones: los criterios del autor se respetan siempre; los patrones vivos te dicen dónde mirar, no que haya un error.

${authorProfile}
</perfil-autor>`
    : `<perfil-autor>
Este documento todavía no tiene perfil. Corrige sin contexto previo.
</perfil-autor>`
}
