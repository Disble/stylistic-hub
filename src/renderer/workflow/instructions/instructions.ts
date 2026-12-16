/** How many instructions a text holds: one per line, blank lines do not count. */
export function countInstructions(text: string): number {
  return text.split('\n').filter((line) => line.trim() !== '').length
}

/** The count in words: "No instructions yet", "1 instruction" or "N instructions". */
export function instructionsLabel(count: number): string {
  if (count === 0) return 'No instructions yet'
  return count === 1 ? '1 instruction' : `${count} instructions`
}
