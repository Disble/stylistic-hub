import type { StylisticWorkflowOutput } from '../../schemas'

/** The preference pass's findings, offered to the integrated correction as input. */
export function buildPreviousCorrectionSection(previousCorrection?: StylisticWorkflowOutput | null) {
  if (!previousCorrection) {
    return ''
  }

  return `<correcion-previa>
Considera este material como insumo editorial enfocado en preferencias explícitas del usuario. Puedes aceptar, refinar, combinar o descartar estos hallazgos según la evidencia del texto, el género y el perfil autoral. NO copies mecánicamente estas sugerencias; intégralas solo cuando mejoren la corrección final.

<suggestions>
${JSON.stringify(previousCorrection.suggestions, null, 2)}
</suggestions>

<clean-patterns>
${JSON.stringify(previousCorrection.cleanPatterns, null, 2)}
</clean-patterns>
</correcion-previa>`
}
