// Copied verbatim from stylistics-backend@8165af5 (src/mastra); keep the prompt text in sync.
import type { StylisticWorkflowInput, StylisticWorkflowOutput } from '../../schemas'
import { SUGGESTION_TYPES_SECTION } from '../prompt-sections'
import { buildAuthorProfileSection, buildPromptIntroduction } from '../stylistic-correction-prompt'
import { buildPreviousCorrectionSection } from './correct-text.prompt.helpers'

/**
 * Builds the correction prompt from workflow input while keeping the genre-
 * specific editorial framing in one place.
 */
export function buildPrompt(
  input: StylisticWorkflowInput,
  authorProfile?: string | null,
  previousCorrection?: StylisticWorkflowOutput | null
) {
  const promptIntroduction = buildPromptIntroduction(input.genero)
  const authorProfileSection = buildAuthorProfileSection(authorProfile)
  const correctionInstruction =
    'Aplica correccion ortotipografica y de estilo integrada respetando la voz autoral y usando el perfil provisto solo si aparece en este prompt.'
  const previousCorrectionSection = buildPreviousCorrectionSection(previousCorrection)

  return `${promptIntroduction}<contrato>
${correctionInstruction}
No leas archivos ni busques perfiles por tu cuenta durante esta tarea.
Usa las instrucciones del agente como protocolo canónico y este prompt solo como payload de ejecución.
</contrato>

${SUGGESTION_TYPES_SECTION}

${previousCorrectionSection ? `${previousCorrectionSection}\n\n` : ''}${authorProfileSection}

<genero>
${input.genero}
</genero>

<texto-corregir>
${input.text}
</texto-corregir>

<respuesta-final>
Devuelve únicamente la salida estructurada solicitada por el workflow.
</respuesta-final>`
}
