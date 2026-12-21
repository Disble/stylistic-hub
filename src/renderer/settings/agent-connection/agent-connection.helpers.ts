/** The time of an instant on this computer's clock as HH:MM, with a leading zero. */
export function clockTime(instant: string): string {
  const at = new Date(instant)
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}
