import { VERSION } from './channels.constants'

/** Major, minor, patch and beta number; a release sorts after all its betas. */
export function versionKey(version: string): number[] | undefined {
  const match = VERSION.exec(version)
  return match ? [1, 2, 3, 4].map((group) => Number(match[group] ?? Number.MAX_SAFE_INTEGER)) : undefined
}
