// The update engine (odd/tasks/update-engine.md S2): one catalog check, revocation of installed versions whose
// key is gone, and the install of the version offered on each component's channel (odd/tasks/channels.md S1, S3,
// S4) for the server and for what is already installed.
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { checkCatalog, type EngineContext } from '../catalog'
import { HUB_ID, installComponent, readInstalled, stageHubInstaller } from '../install'
import { addHistory, componentState, readState, updateState } from '../state'
import { installIdOf, moduleId, revoke, wanted } from './engine.helpers'
import type { CheckReport, UpdateEngine } from './engine.types'

/** An update engine over the components directory `context.root`, trusting `rootKeys` for `keys.json`. */
export function createUpdateEngine(context: EngineContext, rootKeys: readonly Buffer[]): UpdateEngine {
  const engine: UpdateEngine = {
    checkCatalog: () => checkCatalog(context, rootKeys),
    installComponent: (entry, keys) => installComponent(context, entry, keys),
    stageInstaller: (entry, keys) => stageHubInstaller(context, entry, keys),
    readState: () => readState(context.root),
    async markBad(id, version, reason) {
      await updateState(context.root, (state) => {
        const component = componentState(state, id)
        if (!component.bad.includes(version)) component.bad.push(version)
        const time = context.now().toISOString()
        addHistory(state, { time, component: id, from: version, to: null, outcome: 'marked_bad', reason })
      })
    },
    async setCurrent(id, version, reason = null) {
      const { envelope } = await readInstalled(context.root, id, version)
      await updateState(context.root, (state) => {
        const component = componentState(state, id)
        const time = context.now().toISOString()
        addHistory(state, {
          time,
          component: id,
          from: component.current,
          to: version,
          outcome: 'switched',
          reason
        })
        component.previous = component.current
        component.current = version
        component.keyId = envelope.keyId
      })
    },
    async setChannel(id, channel) {
      await updateState(context.root, (state) => {
        if (id === HUB_ID) state.hub = { channel }
        else componentState(state, id).channel = channel
      })
    },
    async recordHubVersion(version) {
      const { history } = await readState(context.root)
      const from = history.findLast((line) => line.component === HUB_ID)?.to ?? null
      if (from === version) return
      await updateState(context.root, (state) => {
        const time = context.now().toISOString()
        addHistory(state, { time, component: HUB_ID, from, to: version, outcome: 'installed', reason: null })
      })
    },
    async requestInstall(id) {
      const module = moduleId(id)
      await updateState(context.root, (state) => {
        componentState(state, module)
      })
    },
    async uninstall(id) {
      const module = moduleId(id)
      await updateState(context.root, (state) => {
        const installed = state.components[module]
        if (!installed) throw new Error(`${module} is not installed`)
        delete state.components[module]
        const time = context.now().toISOString()
        const from = installed.current
        addHistory(state, {
          time,
          component: module,
          from,
          to: null,
          outcome: 'disabled',
          reason: 'uninstalled'
        })
      })
      await rm(join(context.root, module), { recursive: true, force: true })
    },
    async runCheck() {
      const check = await engine.checkCatalog()
      if (check.status !== 'ok') return { catalog: check.reason, installs: [] }
      await revoke(context, check.keys)
      const installId = await installIdOf(context.root)
      const state = await readState(context.root)
      const installs: CheckReport['installs'] = []
      for (const entry of wanted(state, check.catalog.components, installId)) {
        const outcome = await installComponent(context, entry, check.keys)
        installs.push({ id: entry.id, version: entry.version, outcome })
      }
      return { catalog: 'ok', installs, verified: { catalog: check.catalog, keys: check.keys, installId } }
    }
  }
  return engine
}
