/** Instructions as stored: trimmed, and blank text means none. */
export function normalizeCorrectionInstructions(value: string | null): string | null {
  return value?.trim() || null
}
