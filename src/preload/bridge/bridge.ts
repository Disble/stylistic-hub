import { contextBridge, ipcRenderer } from 'electron'
import type {
  HubBridge,
  LanguageToolStatus,
  ProfileProposal,
  ProposalProgress,
  ServerStatus,
  VoiceStatus
} from '../../shared/bridge'
import type { LoginEvent } from '../../shared/login/login'
import { subscribe } from './bridge.helpers'

/** Builds the renderer-facing API, which the preload exposes as `window.hub`. */
export function createHubBridge(): HubBridge {
  return {
    versions: {
      electron: process.versions.electron ?? '',
      node: process.versions.node
    },
    provider: {
      list: () => ipcRenderer.invoke('hub:provider:list'),
      listModels: () => ipcRenderer.invoke('hub:provider:list-models'),
      getModel: () => ipcRenderer.invoke('hub:provider:get-model'),
      getRetiredModel: () => ipcRenderer.invoke('hub:provider:get-retired-model'),
      setModel: (provider, modelId) => ipcRenderer.invoke('hub:provider:set-model', provider, modelId),
      logout: (providerId) => ipcRenderer.invoke('hub:provider:logout', providerId),
      getLocal: () => ipcRenderer.invoke('hub:provider:get-local'),
      connectLocal: (baseUrl) => ipcRenderer.invoke('hub:provider:connect-local', baseUrl),
      checkLocal: () => ipcRenderer.invoke('hub:provider:check-local'),
      disconnectLocal: () => ipcRenderer.invoke('hub:provider:disconnect-local'),
      getFastMode: () => ipcRenderer.invoke('hub:provider:get-fast-mode'),
      setFastMode: (enabled) => ipcRenderer.invoke('hub:provider:set-fast-mode', enabled),
      startLogin: (providerId, type) => ipcRenderer.invoke('hub:login:start', providerId, type),
      answerPrompt: (loginId, promptId, value) =>
        ipcRenderer.invoke('hub:login:answer', loginId, promptId, value),
      cancelLogin: (loginId) => ipcRenderer.invoke('hub:login:cancel', loginId),
      onLoginEvent: (listener) => subscribe<LoginEvent>('hub:login-event', listener)
    },
    pipeline: {
      get: () => ipcRenderer.invoke('hub:pipeline:get'),
      setOption: (step, option, value) => ipcRenderer.invoke('hub:pipeline:set-option', step, option, value),
      useModelEverywhere: (provider, modelId) =>
        ipcRenderer.invoke('hub:pipeline:use-model-everywhere', provider, modelId)
    },
    developer: {
      get: () => ipcRenderer.invoke('hub:developer:get'),
      set: (change) => ipcRenderer.invoke('hub:developer:set', change),
      agent: () => ipcRenderer.invoke('hub:developer:agent')
    },
    startup: {
      get: () => ipcRenderer.invoke('hub:startup:get'),
      set: (on) => ipcRenderer.invoke('hub:startup:set', on)
    },
    exaKey: {
      saved: () => ipcRenderer.invoke('hub:exa-key:saved'),
      save: (key) => ipcRenderer.invoke('hub:exa-key:save', key),
      remove: () => ipcRenderer.invoke('hub:exa-key:remove')
    },
    experiments: {
      open: (name, suggestionId) => ipcRenderer.invoke('hub:experiments:open', name, suggestionId),
      list: () => ipcRenderer.invoke('hub:experiments:list'),
      get: (experimentId) => ipcRenderer.invoke('hub:experiments:get', experimentId),
      startTest: (testId) => ipcRenderer.invoke('hub:experiments:start-test', testId),
      close: (experimentId) => ipcRenderer.invoke('hub:experiments:close', experimentId),
      testRecord: (testId) => ipcRenderer.invoke('hub:experiments:test-record', testId),
      canvas: (experimentId) => ipcRenderer.invoke('hub:experiments:canvas', experimentId),
      choose: (cardId, choice) => ipcRenderer.invoke('hub:experiments:choose', cardId, choice),
      comment: (cardId, comment) => ipcRenderer.invoke('hub:experiments:comment', cardId, comment)
    },
    analyses: {
      running: () => ipcRenderer.invoke('hub:analyses:running')
    },
    observability: {
      totals: (filter) => ipcRenderer.invoke('hub:observability:totals', filter),
      breakdown: (query) => ipcRenderer.invoke('hub:observability:breakdown', query),
      series: (filter) => ipcRenderer.invoke('hub:observability:series', filter),
      author: (filter) => ipcRenderer.invoke('hub:observability:author', filter),
      analyses: (query) => ipcRenderer.invoke('hub:observability:analyses', query),
      requests: (query) => ipcRenderer.invoke('hub:observability:requests', query),
      suggestions: (query) => ipcRenderer.invoke('hub:observability:suggestions', query),
      analysis: (analysisId) => ipcRenderer.invoke('hub:observability:analysis', analysisId)
    },
    server: {
      status: () => ipcRenderer.invoke('hub:server:status'),
      restart: () => ipcRenderer.invoke('hub:server:restart'),
      openLogs: () => ipcRenderer.invoke('hub:server:open-logs'),
      channels: () => ipcRenderer.invoke('hub:server:channels'),
      setChannel: (target, channel) => ipcRenderer.invoke('hub:server:set-channel', target, channel),
      exportDiagnostics: () => ipcRenderer.invoke('hub:server:export-diagnostics'),
      onStatus: (listener) => subscribe<ServerStatus>('hub:server-status', listener)
    },
    library: {
      list: () => ipcRenderer.invoke('hub:library:list'),
      install: (id) => ipcRenderer.invoke('hub:library:install', id),
      uninstall: (id) => ipcRenderer.invoke('hub:library:uninstall', id),
      check: () => ipcRenderer.invoke('hub:library:check'),
      restart: () => ipcRenderer.invoke('hub:library:restart'),
      onChecked: (listener) => {
        const handler = () => listener()
        ipcRenderer.on('hub:library-checked', handler)
        return () => void ipcRenderer.removeListener('hub:library-checked', handler)
      }
    },
    profiles: {
      list: () => ipcRenderer.invoke('hub:profiles:list'),
      get: (id) => ipcRenderer.invoke('hub:profiles:get', id),
      save: (id, markdown, expectedUpdatedAt) =>
        ipcRenderer.invoke('hub:profiles:save', id, markdown, expectedUpdatedAt),
      rename: (id, title) => ipcRenderer.invoke('hub:profiles:rename', id, title),
      propose: (id, markdown, request, options) => {
        if (!options) return ipcRenderer.invoke('hub:profiles:propose', id, markdown, request)
        // Main tags each progress event with the request id, so two proposals never hear each other's.
        const { onProgress, images, requestId = crypto.randomUUID() } = options
        const stop = onProgress
          ? subscribe<{ requestId: string; progress: ProposalProgress }>(
              'hub:profiles:progress',
              (event) => event.requestId === requestId && onProgress(event.progress)
            )
          : () => undefined
        return ipcRenderer
          .invoke('hub:profiles:propose', id, markdown, request, requestId, images)
          .finally(stop) as Promise<ProfileProposal>
      },
      cancelProposal: (requestId) => ipcRenderer.invoke('hub:profiles:cancel-proposal', requestId),
      capabilities: () => ipcRenderer.invoke('hub:profiles:capabilities')
    },
    voice: {
      status: () => ipcRenderer.invoke('hub:voice:status'),
      download: () => ipcRenderer.invoke('hub:voice:download'),
      cancelDownload: () => ipcRenderer.invoke('hub:voice:cancel-download'),
      prepare: () => ipcRenderer.invoke('hub:voice:prepare'),
      transcribe: (pcm) => ipcRenderer.invoke('hub:voice:transcribe', pcm),
      onStatus: (listener) => subscribe<VoiceStatus>('hub:voice-status', listener)
    },
    languageTool: {
      status: () => ipcRenderer.invoke('hub:languagetool:status'),
      retry: () => ipcRenderer.invoke('hub:languagetool:retry'),
      onStatus: (listener) => subscribe<LanguageToolStatus>('hub:languagetool-status', listener)
    },
    word: {
      status: () => ipcRenderer.invoke('hub:word:status'),
      connect: () => ipcRenderer.invoke('hub:word:connect'),
      disconnect: () => ipcRenderer.invoke('hub:word:disconnect')
    },
    obsidian: {
      vaults: (moduleId) => ipcRenderer.invoke('hub:obsidian:vaults', moduleId),
      install: (moduleId, vaultPath) => ipcRenderer.invoke('hub:obsidian:install', moduleId, vaultPath),
      remove: (moduleId, vaultPath) => ipcRenderer.invoke('hub:obsidian:remove', moduleId, vaultPath)
    }
  }
}

contextBridge.exposeInMainWorld('hub', createHubBridge())
