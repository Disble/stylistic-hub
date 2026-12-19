import { ipcMain } from 'electron'
import type { ObservabilitySource } from './ipc-observability.types'

/** Serves the metrics, explore and analysis-detail screens: one channel per read of the record. */
export function registerObservabilityIpc(observability: ObservabilitySource): void {
  ipcMain.handle('hub:observability:totals', (_e, filter) => observability.totals(filter))
  ipcMain.handle('hub:observability:breakdown', (_e, query) => observability.breakdown(query))
  ipcMain.handle('hub:observability:series', (_e, filter) => observability.series(filter))
  ipcMain.handle('hub:observability:author', (_e, filter) => observability.author(filter))
  ipcMain.handle('hub:observability:analyses', (_e, query) => observability.analyses(query))
  ipcMain.handle('hub:observability:requests', (_e, query) => observability.requests(query))
  ipcMain.handle('hub:observability:suggestions', (_e, query) => observability.suggestions(query))
  ipcMain.handle('hub:observability:analysis', (_e, analysisId: string) => observability.analysis(analysisId))
}
