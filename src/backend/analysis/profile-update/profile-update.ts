// Adapted from stylistics-backend@8165af5 (load-author-profile.helpers.ts and
// update-profile.helpers.ts). Hub changes: the profile is identified by the document key, and the
// prompt carries the conventions the corrector observed.
import { WORD_PATTERN } from './profile-update.constants'
import { buildWordCountInstructions, extractProfileCorrectionPatternsSection } from './profile-update.helpers'
import type { UpdateDocumentStyleProfileInput } from './profile-update.types'

/** Counts words in the persisted living correction-patterns layer deterministically. */
export function countProfileCorrectionPatternsWords(profileMarkdown: string) {
  return extractProfileCorrectionPatternsSection(profileMarkdown).match(WORD_PATTERN)?.length ?? 0
}

/** Builds the prompt used by the update-profile step. */
export function buildUpdateProfilePrompt(input: UpdateDocumentStyleProfileInput): string {
  const wordCountInstructions = buildWordCountInstructions(input.correctionPatternsWordCount)

  return `<contrato>
Actualiza el perfil documental persistido con id \`${input.documentKey}\`.
Aplica estrictamente la Política de escritura segura de tu protocolo canónico.
Este prompt solo define el estado determinístico de la ejecución; las reglas de edición, preservación, borrado, transición y aborto viven en tu protocolo.
Trata el markdown provisto como documento objetivo. No inventes rutas, no menciones workspace y no devuelvas prosa libre fuera del output estructurado.
Preserva la estructura canónica completa de \`## PATRONES VIVOS\`: \`### Ortografía\`, \`### Gramática\`, \`### Puntuación\`, \`### Tipografía\`, \`### Léxico\`, \`### Estilo\`, aunque alguna subsección no tenga viñetas todavía.
Preserva también \`## CONVENCIONES\` y \`## CRITERIOS DE INTERVENCIÓN\` según tu protocolo.
</contrato>

<perfil>
Perfil documental actual:
~~~markdown
${input.currentProfileMarkdown}
~~~
</perfil>

<metricas>
${wordCountInstructions}</metricas>

<datos>
Sugerencias de corrección de esta sesión:
${JSON.stringify(input.suggestions, null, 2)}

Patrones encontrados limpios (evidencia positiva):
${JSON.stringify(input.cleanPatterns, null, 2)}

Convenciones que el texto sigue, según el corrector:
${JSON.stringify(input.conventions, null, 2)}
</datos>

<respuesta-final>
Devuelve el documento markdown completo actualizado y un change summary breve indicando agregados, podas, transiciones o convenciones registradas, o explica por qué descartaste cambios si no corresponde actualizar.
</respuesta-final>`
}
