import {
  CORRECTION_PATTERNS_SECTION_HEADING,
  PROFILE_WORD_COUNT_MAX,
  PROFILE_WORD_COUNT_MIN,
  TOP_LEVEL_SECTION_PATTERN
} from './profile-update.constants'

/**
 * Extracts the markdown body that belongs to the living-patterns section. The
 * heading itself is excluded so the count reflects stored correction patterns,
 * not structural markdown.
 */
export function extractProfileCorrectionPatternsSection(profileMarkdown: string) {
  const correctionPatternsHeadingIndex = profileMarkdown.indexOf(CORRECTION_PATTERNS_SECTION_HEADING)

  if (correctionPatternsHeadingIndex === -1) {
    return ''
  }

  const sectionBodyStartIndex = correctionPatternsHeadingIndex + CORRECTION_PATTERNS_SECTION_HEADING.length
  TOP_LEVEL_SECTION_PATTERN.lastIndex = sectionBodyStartIndex

  const nextTopLevelSectionMatch = TOP_LEVEL_SECTION_PATTERN.exec(profileMarkdown)
  const sectionBodyEndIndex = nextTopLevelSectionMatch?.index ?? profileMarkdown.length

  return profileMarkdown.slice(sectionBodyStartIndex, sectionBodyEndIndex).trim()
}

/** The metrics block telling the profile agent how much room the living patterns have left. */
export function buildWordCountInstructions(correctionPatternsWordCount: number): string {
  const metricsLine =
    `Conteo determinístico de palabras para ## PATRONES VIVOS: ${correctionPatternsWordCount} palabras ` +
    `(min=${PROFILE_WORD_COUNT_MIN}, max=${PROFILE_WORD_COUNT_MAX}).\n`

  if (correctionPatternsWordCount > PROFILE_WORD_COUNT_MAX) {
    return (
      metricsLine +
      'ESTADO: ZONA ROJA. Compacta el perfil vivo.\n' +
      '- Fusiona patrones semánticamente duplicados dentro de la categoría canónica.\n' +
      '- Conserva los criterios de intervención intactos salvo que la evidencia actual exija directamente un cambio.\n'
    )
  }

  if (correctionPatternsWordCount >= PROFILE_WORD_COUNT_MIN) {
    return (
      metricsLine +
      'ESTADO: ZONA AMARILLA. Aplica una actualización normal con presión estricta contra duplicados.\n'
    )
  }

  return metricsLine + 'ESTADO: ZONA VERDE. Aplica una actualización normal.\n'
}
