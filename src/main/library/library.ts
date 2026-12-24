// The Library screen's data and actions (odd/tasks/module-library.md S5): one entry per component, from
// `state.json` and the last catalog a check verified, which only this module keeps (in memory, since it opened).
import type { Channel, HubUpdateStatus, LastCheck, Library, LibraryComponent } from '../../shared/bridge'
import { channelOf, newestInstallable, replaces } from '../updates/channels'
import type { CheckReport, UpdateEngine } from '../updates/engine'
import { HUB_ID } from '../updates/install'
import type { SelfUpdate } from '../updates/self-update'
import type { UpdateState } from '../updates/state'
import type { WordCandidate } from '../word-integration/word-integration.types'
import { HISTORY_LINES } from './library.constants'
import { hubReplaces, kindOf, obsidianFacts, wordFacts } from './library.helpers'
import type { Verified } from './library.types'

/**
 * The cards: the server and the hub always, then every module in the state or in the catalog. `offers` is the version
 * each channel would leave installed, by the engine's own rules: its newest offer, or the installed version when that
 * channel would not replace it (a beta never goes back); `available` is the offer of the channel the component follows;
 * `hubUpdate`, where the hub's own update stands; a Word module that does not fit `wordBuild` (when it is known) is
 * marked `notForThisWord`, and the Obsidian plugin `obsidianMissing` when `obsidianFound` is false. What a module
 * declares comes from the catalog, or from its installed version (`installedModules`) when the catalog has no entry.
 */
export function buildLibrary(
  state: UpdateState,
  verified: Verified | undefined,
  hubVersion: string,
  hubUpdate?: HubUpdateStatus,
  wordBuild?: string,
  obsidianFound?: boolean,
  installedModules: WordCandidate[] = []
): Library {
  const entries = verified?.catalog.components ?? []
  const modules = [...new Set([...Object.keys(state.components), ...entries.map((entry) => entry.id)])]
    .filter((id) => kindOf(id) === 'module')
    .sort()
  const components = ['server', HUB_ID, ...modules].map((id): LibraryComponent => {
    const channel = channelOf(state, id)
    const entry = state.components[id]
    const current = id === HUB_ID ? hubVersion : (entry?.current ?? null)
    const offerOn = (on: Channel): string | null => {
      // The hub keeps no bad list: its self-update takes the newest offered (updates/self-update.ts).
      const bad = id === HUB_ID ? [] : (entry?.bad ?? [])
      const offer = verified && newestInstallable(entries, id, bad, on, verified.installId)
      if (!offer) return null
      const replaced =
        id === HUB_ID ? hubReplaces(offer.version, hubVersion, on) : replaces(offer.version, current, on)
      return replaced ? offer.version : current
    }
    const offers = { stable: offerOn('stable'), beta: offerOn('beta') }
    const declared: WordCandidate | undefined =
      entries.find((item) => item.id === id) ?? installedModules.find((item) => item.id === id)
    return {
      id,
      kind: kindOf(id),
      installed: current,
      requested: Boolean(entry && !entry.current),
      channel,
      available: offers[channel],
      offers,
      ...wordFacts(declared, wordBuild),
      ...obsidianFacts(declared, obsidianFound),
      ...(id === HUB_ID && hubUpdate && { update: hubUpdate }),
      history: state.history
        .filter((line) => line.component === id)
        .slice(-HISTORY_LINES)
        .reverse()
        .map(({ time, from, to, outcome, reason }) => ({ time, from, to, outcome, reason }))
    }
  })
  return { firstRun: !state.components['server']?.current, catalog: Boolean(verified), components }
}

/**
 * The library over `engine`: `observe` keeps each check's verified catalog and when it ended; `check` runs a
 * catalog check now and the screen says so until it ends; `restart` quits the hub into the update `hubUpdate`
 * downloaded.
 */
export function createLibrary({
  engine,
  check,
  hubVersion,
  hubUpdate = { status: () => undefined, restart: () => undefined },
  wordBuild = async () => undefined,
  obsidianFound = async () => undefined,
  installedModules = async () => [],
  now = () => new Date()
}: {
  engine: Pick<UpdateEngine, 'readState' | 'requestInstall' | 'uninstall'>
  check: () => void
  hubVersion: string
  hubUpdate?: Pick<SelfUpdate, 'status' | 'restart'>
  /** The build of the installed Word, which the cards of Word modules are judged by; undefined when unknown. */
  wordBuild?: () => Promise<string | undefined>
  /** Whether Obsidian is on this computer, which the Obsidian plugin's card is judged by; undefined when unknown. */
  obsidianFound?: () => Promise<boolean | undefined>
  /** What the installed modules declare, for their cards until a catalog check verifies. */
  installedModules?: () => Promise<WordCandidate[]>
  now?: () => Date
}) {
  let verified: Verified | undefined
  let checking = false
  let lastCheck: LastCheck | undefined
  const checkNow = () => {
    checking = true
    check()
  }
  return {
    observe(report: CheckReport): void {
      if (report.verified) verified = report.verified
      checking = false
      lastCheck = { time: now().toISOString(), result: report.catalog }
    },
    async list(): Promise<Library> {
      const library = buildLibrary(
        await engine.readState(),
        verified,
        hubVersion,
        hubUpdate.status(),
        await wordBuild(),
        await obsidianFound(),
        await installedModules()
      )
      return { ...library, checking, ...(lastCheck && { lastCheck }) }
    },
    async restart(): Promise<void> {
      hubUpdate.restart()
    },
    /** The engine installs a requested module at the next check, so one runs right away. */
    async install(id: string): Promise<void> {
      await engine.requestInstall(id)
      checkNow()
    },
    /** The check that follows refreshes the module switch: the module stops being served and registered in Word. */
    async uninstall(id: string): Promise<void> {
      await engine.uninstall(id)
      checkNow()
    },
    /** What the modules of the last verified catalog declare, for choosing the module Word gets. */
    wordModules: (): WordCandidate[] =>
      (verified?.catalog.components ?? []).map(({ id, kind, provides, requires }) => ({
        id,
        kind,
        ...(provides && { provides }),
        ...(requires && { requires })
      })),
    check: checkNow
  }
}
