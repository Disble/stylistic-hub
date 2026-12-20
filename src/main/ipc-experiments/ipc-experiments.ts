import { ipcMain } from 'electron'
import type { ExperimentsSource } from './ipc-experiments.types'

/** Serves the Experiments screens: the list, one experiment, and the start of a planned test. */
export function registerExperimentsIpc(experiments: ExperimentsSource): void {
  ipcMain.handle('hub:experiments:list', () => experiments.list())
  ipcMain.handle('hub:experiments:get', (_e, experimentId: string) => experiments.get(experimentId))
  ipcMain.handle('hub:experiments:start-test', (_e, testId: string) => experiments.startTest(testId))
}
