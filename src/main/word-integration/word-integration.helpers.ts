import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { WORD_MODULE_ID } from '../../shared/bridge'
import { MIN_WORD, WORD_CORRECTOR_ROLE, WORD_MODULE_KIND } from './word-integration.constants'
import type { WordCandidate } from './word-integration.types'

/** The sha256 of a manifest's content. */
export function hashOf(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex')
}

/**
 * Where the hash of a module manifest's last registration is kept: beside its component folder
 * (`components/<id>.registered.sha256`), because an install deletes everything else inside that folder.
 */
export function hashFileOf(manifest: string): string {
  return `${dirname(manifest)}.registered.sha256`
}

/** Whether module manifest `file` changed since it was last registered. */
export function changedSinceRegistered(file: string): boolean {
  const hashFile = hashFileOf(file)
  return !existsSync(hashFile) || readFileSync(hashFile, 'utf8') !== hashOf(file)
}

/** Whether build `version` (`16.0.4266.1001`) comes before build `minimum`, number by number. */
export function olderThan(version: string, minimum: string): boolean {
  const have = version.split('.').map(Number)
  for (const [index, wanted] of minimum.split('.').map(Number).entries()) {
    if (have[index] !== wanted) return Number(have[index]) < wanted
  }
  return false
}

/** Whether `value` is a Word build such as `16.0.4266.1001`. */
const isBuild = (value: unknown): value is string => typeof value === 'string' && /^\d+(\.\d+)+$/.test(value)

/** Whether `candidate` is a module that corrects style in Word: an office-addin whose role is `word-corrector`. */
export function isWordModule({ kind, provides }: WordCandidate): boolean {
  return kind === WORD_MODULE_KIND && (provides?.['role'] ?? WORD_CORRECTOR_ROLE) === WORD_CORRECTOR_ROLE
}

/** The Word range a module declares: `from` is the first build it supports, `before` the first it no longer does. */
interface WordRange {
  from?: unknown
  before?: unknown
}

/**
 * The Word range `candidate` declares in `requires.word`. A module that declares neither a role nor a range
 * supports every build from `MIN_WORD` (all versions published before declarations existed); one that declares
 * a role without a range supports every build.
 */
function declaredRange({ provides, requires }: WordCandidate): WordRange {
  const declared = requires?.['word']
  if (typeof declared === 'object' && declared !== null) return declared
  return provides?.['role'] === undefined && declared === undefined ? { from: MIN_WORD.build } : {}
}

/**
 * Whether `build` is inside `range`. A build that cannot be read counts as a current Word, so it fits a range
 * with no `before`. A bound that is not a build makes the range fit nothing.
 */
function holds({ from, before }: WordRange, build: string | undefined): boolean {
  const bounds = [from, before].filter((bound) => bound !== undefined)
  if (!bounds.every(isBuild)) return false
  if (!build) return before === undefined
  const supported = from === undefined || !olderThan(build, String(from))
  return supported && (before === undefined || olderThan(build, String(before)))
}

/** How the hub names `build`: the year of the first Word the first add-in supports, else the build itself. */
const nameOfBuild = (build: unknown) => (build === MIN_WORD.build ? MIN_WORD.name : `build ${String(build)}`)

/**
 * Which Word the module `candidate` works with, worded for the screens, and the build range behind it for a
 * details row. One function words both so they never disagree: `worksWith` names Word by year ("Word before
 * 2024", "Word 2024 or later, and Microsoft 365"), any other bound by build; `buildRange` writes the builds
 * ("before 16.0.16731.20234", "16.0.16731.20234 or later", "<from> up to <before>"). Undefined for a module that
 * is not a Word module or declares no usable range, whose screens keep their own text.
 */
export function rangeWords(candidate: WordCandidate): { worksWith: string; buildRange: string } | undefined {
  if (!isWordModule(candidate)) return undefined
  const { from, before } = declaredRange(candidate)
  if (![from, before].filter((bound) => bound !== undefined).every(isBuild)) return undefined
  if (from === undefined) {
    return before === undefined
      ? undefined
      : { worksWith: `Word before ${nameOfBuild(before)}`, buildRange: `before ${before}` }
  }
  const first = `Word ${nameOfBuild(from)}`
  if (before !== undefined) {
    return { worksWith: `${first} up to ${nameOfBuild(before)}`, buildRange: `${from} up to ${before}` }
  }
  return {
    worksWith: from === MIN_WORD.build ? `${first} or later, and Microsoft 365` : `${first} or later`,
    buildRange: `${from} or later`
  }
}

/** `candidates` without a later listing of an id already listed: a module listed twice counts as its first. */
function firstListings(candidates: readonly WordCandidate[]): WordCandidate[] {
  const seen = new Set<string>()
  return candidates.filter(({ id }) => !seen.has(id) && seen.add(id))
}

/**
 * Whether `candidate` is a Word module whose declared range does not hold Word build `build`. A build that
 * cannot be read counts as a current Word, as in `wordModuleFor`.
 */
export function misfits(candidate: WordCandidate, build: string | undefined): boolean {
  return isWordModule(candidate) && !holds(declaredRange(candidate), build)
}

/**
 * The module Word gets for its installed `build`: the Word module among `candidates` that supports it, the
 * hub's own default (`WORD_MODULE_ID`) first, else the first listed. A module listed twice counts as its first
 * listing, so list the installed components before the catalog. `WORD_MODULE_ID` when none fits or none is known.
 */
export function wordModuleFor(build: string | undefined, candidates: readonly WordCandidate[]): string {
  const fitting = firstListings(candidates).filter(
    (candidate) => isWordModule(candidate) && holds(declaredRange(candidate), build)
  )
  return (fitting.find(({ id }) => id === WORD_MODULE_ID) ?? fitting[0])?.id ?? WORD_MODULE_ID
}

/**
 * The first of `candidates` that is installed (`isInstalled`) and does not fit `build`, as its first listing
 * declares it: the module the user has that this Word cannot use.
 */
export function installedMisfit(
  build: string | undefined,
  candidates: readonly WordCandidate[],
  isInstalled: (id: string) => boolean
): string | undefined {
  return firstListings(candidates).find(
    ({ id, ...rest }) => isInstalled(id) && misfits({ id, ...rest }, build)
  )?.id
}
