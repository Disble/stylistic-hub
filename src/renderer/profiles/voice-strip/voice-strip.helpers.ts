/** The megabytes of a byte count, as the prompt states the model's size. */
export function megabytes(bytes: number): number {
  return Math.round(bytes / 1_000_000)
}
