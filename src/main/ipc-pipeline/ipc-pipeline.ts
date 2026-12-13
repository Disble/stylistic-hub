import { ipcMain } from 'electron'
import type { GlobalModel, PipelineSource } from './ipc-pipeline.types'

/** Serves the Workflow screen and the "model for every AI step" of the Provider screen. */
export function registerPipelineIpc(pipeline: PipelineSource, model: GlobalModel): void {
  ipcMain.handle('hub:pipeline:get', () => pipeline.get())
  ipcMain.handle('hub:pipeline:set-option', (_e, step: string, option: string, value: unknown) =>
    pipeline.setOption(step, option, value)
  )
  // The global model first: if Pi refuses it, every step keeps the model it had.
  ipcMain.handle('hub:pipeline:use-model-everywhere', async (_e, provider: string, modelId: string) => {
    await model.setModel(provider, modelId)
    return pipeline.clearModels()
  })
}
