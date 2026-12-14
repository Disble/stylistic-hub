// Adapted from stylistics-backend@8165af5 (src/mastra); the hub owns this text since the MVP.
/**
 * Shares the stable editorial prompt fragments reused by stylistic workflow
 * steps that emit the canonical structured correction payload.
 */
import { FICTION_EDITORIAL_FRAME, GENRE_RULES, NORM_SECTIONS } from './prompt-sections'
import type { PromptGenre } from '../schemas'

/** Restores the compact prompt prelude that existed before prompt inflation, plus the norms `text` can need. */
export function buildPromptIntroduction(genero: PromptGenre, text: string) {
  const sections: string[] = []

  if (genero === 'narrativa-literaria') {
    sections.push(FICTION_EDITORIAL_FRAME)
  }

  const genreRules = GENRE_RULES[genero]

  if (genreRules) {
    sections.push(genreRules)
  }

  for (const norm of NORM_SECTIONS) {
    if ((norm.genre ?? genero) === genero && norm.appliesTo.test(text)) sections.push(norm.text)
  }

  return sections.length > 0 ? `${sections.join('\n\n')}\n\n` : ''
}

/** Keeps the resolved profile inline so the agent never needs extra reads. */
export function buildAuthorProfileSection(authorProfile?: string | null) {
  return authorProfile
    ? `<perfil-autor>
Perfil del documento. Úsalo como indica <contexto-autor> en tus instrucciones.

${authorProfile}
</perfil-autor>`
    : `<perfil-autor>
Este documento todavía no tiene perfil. Corrige sin contexto previo.
</perfil-autor>`
}
