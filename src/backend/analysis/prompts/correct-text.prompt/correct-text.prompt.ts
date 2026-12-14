// Adapted from stylistics-backend@8165af5 (src/mastra); the hub owns this text since the MVP.
import type { StylisticWorkflowInput, StylisticWorkflowOutput } from '../../schemas'
import { SUGGESTION_TYPES_SECTION } from '../prompt-sections'
import { buildAuthorProfileSection, buildPromptIntroduction } from '../stylistic-correction-prompt'
import type { StaticCheckFinding } from '../../static-findings'
import {
  buildPreviousCorrectionSection,
  buildStaticFindingsSection,
  buildUserPreferencesSection
} from './correct-text.prompt.helpers'

/**
 * Builds the correction prompt from workflow input while keeping the genre-
 * specific editorial framing in one place. The user's explicit preferences go in too: the
 * preference pass only finds what they point at, so without them this correction could undo them.
 */
export function buildPrompt(
  input: StylisticWorkflowInput,
  authorProfile?: string | null,
  previousCorrection?: StylisticWorkflowOutput | null,
  correctionInstructions?: string | null,
  findings?: readonly StaticCheckFinding[]
) {
  const promptIntroduction = buildPromptIntroduction(input.genero, input.text)
  const authorProfileSection = buildAuthorProfileSection(authorProfile)
  const previousCorrectionSection = buildPreviousCorrectionSection(previousCorrection)
  const userPreferencesSection = buildUserPreferencesSection(correctionInstructions)
  const findingsSection = buildStaticFindingsSection(findings)

  return `${promptIntroduction}<contrato>
Aplica una corrección ortotipográfica y de estilo integrada que respete la voz del autor.
Tus instrucciones de agente son el protocolo; este prompt solo trae lo que hay que corregir.
</contrato>

${SUGGESTION_TYPES_SECTION}

${userPreferencesSection ? `${userPreferencesSection}\n\n` : ''}${previousCorrectionSection ? `${previousCorrectionSection}\n\n` : ''}${findingsSection ? `${findingsSection}\n\n` : ''}${authorProfileSection}

<genero>
${input.genero}
</genero>

<texto-corregir>
${input.text}
</texto-corregir>

<respuesta-final>
Devuelve únicamente la salida estructurada solicitada.
</respuesta-final>`
}
