import { ipcMain } from 'electron'
import type { ExperimentsSource } from './ipc-experiments.types'

/** Serves the Experiments screens: the list, one experiment, its canvas and a choice on it, and the start of a planned test. */
export function registerExperimentsIpc(experiments: ExperimentsSource): void {
  ipcMain.handle('hub:experiments:list', () => experiments.list())
  ipcMain.handle('hub:experiments:get', (_e, experimentId: string) => experiments.get(experimentId))
  ipcMain.handle('hub:experiments:start-test', (_e, testId: string) => experiments.startTest(testId))
  ipcMain.handle('hub:experiments:canvas', (_e, experimentId: string) => experiments.canvas(experimentId))
  ipcMain.handle('hub:experiments:choose', (_e, cardId: string, choice: string) =>
    experiments.choose(cardId, choice)
  )
}
