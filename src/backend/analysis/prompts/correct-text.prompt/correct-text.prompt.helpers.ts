import type { StylisticWorkflowOutput } from '../../schemas'
import type { StaticCheckFinding } from '../../static-findings'

/** The user's explicit correction preferences, for the whole integrated correction; none when unset. */
export function buildUserPreferencesSection(correctionInstructions?: string | null) {
  if (!correctionInstructions) {
    return ''
  }

  return `<preferencias-usuario>
Preferencias explícitas del usuario. Respétalas en toda la corrección y no propongas nada que vaya en su contra.

${correctionInstructions}
</preferencias-usuario>`
}

/** The preference pass's findings, offered to the integrated correction as input. */
export function buildPreviousCorrectionSection(previousCorrection?: StylisticWorkflowOutput | null) {
  if (!previousCorrection) {
    return ''
  }

  return `<correccion-previa>
Considera este material como insumo editorial enfocado en preferencias explícitas del usuario. Puedes aceptar, refinar, combinar o descartar estos hallazgos según la evidencia del texto, el género y el perfil autoral. NO copies mecánicamente estas sugerencias; intégralas solo cuando mejoren la corrección final.

<suggestions>
${JSON.stringify(previousCorrection.suggestions, null, 2)}
</suggestions>

<clean-patterns>
${JSON.stringify(previousCorrection.cleanPatterns, null, 2)}
</clean-patterns>
</correccion-previa>`
}

/**
 * The step-1 findings, offered to the correction as hints; empty when there are none, so the
 * prompt stays as it was. The model answers through `covers`, `passThrough` and `discarded`, and a
 * finding it leaves out is not applied. Offsets are left out: the hub places a passed finding itself.
 */
export function buildStaticFindingsSection(findings?: readonly StaticCheckFinding[]) {
  if (!findings || findings.length === 0) {
    return ''
  }

  const hints = findings.map(({ id, rule, text, message, replacements, category }) => ({
    id,
    rule,
    text,
    message,
    replacements,
    category
  }))

  return `<hallazgos-estaticos>
Un revisor automático marcó estos hallazgos en el texto. Son pistas, no órdenes: júzgalos con el texto delante y discrepa cuando haga falta. Cada uno tiene un id y debes resolverlo de una de estas tres formas:
- Fusionarlo: si una de tus sugerencias ya lo corrige (por ejemplo, una reescritura que arregla varios), añade su id al campo \`covers\` de esa sugerencia.
- Dejarlo pasar: si lo aceptas tal cual, añade su id a \`passThrough\`. El hub crea la sugerencia con su posición y su primer reemplazo, así que no escribas ni la posición ni el reemplazo. Sin reemplazo no puede pasar.
- Descartarlo: añade \`{ "id": "...", "reason": "..." }\` a \`discarded\` y explica el motivo en una frase.
Un hallazgo que no resuelves no se aplica. Si una sugerencia tuya solapa un hallazgo que dejaste pasar, vale la tuya.

<hallazgos>
${JSON.stringify(hints, null, 2)}
</hallazgos>
</hallazgos-estaticos>`
}
