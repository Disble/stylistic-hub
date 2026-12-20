import { ipcMain } from 'electron'
import type { ExperimentsSource } from './ipc-experiments.types'

/** Serves the Experiments screens: the start from a suggestion, the list, one experiment, its canvas, a choice and a comment on a card, the start of a planned test, the end of a session and the record of a test. */
export function registerExperimentsIpc(experiments: ExperimentsSource): void {
  ipcMain.handle('hub:experiments:open', (_e, name: string, suggestionId: string) =>
    experiments.open(name, suggestionId)
  )
  ipcMain.handle('hub:experiments:list', () => experiments.list())
  // The reads and writes that take one id, each on the channel its name gives.
  const byId = {
    get: (id: string) => experiments.get(id),
    'start-test': (id: string) => experiments.startTest(id),
    close: (id: string) => experiments.close(id),
    'test-record': (id: string) => experiments.testRecord(id),
    canvas: (id: string) => experiments.canvas(id)
  }
  for (const [name, call] of Object.entries(byId))
    ipcMain.handle(`hub:experiments:${name}`, (_e, id: string) => call(id))
  ipcMain.handle('hub:experiments:choose', (_e, cardId: string, choice: string) =>
    experiments.choose(cardId, choice)
  )
  ipcMain.handle('hub:experiments:comment', (_e, cardId: string, comment: string) =>
    experiments.comment(cardId, comment)
  )
}
