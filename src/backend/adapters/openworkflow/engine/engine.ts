import { OpenWorkflow } from 'openworkflow'
import { BackendSqlite } from 'openworkflow/sqlite'
import type { ChildResult, RunState, Step, WorkflowEngine } from '../../../ports/workflow-engine'
import { STATUS } from './engine.constants'
import { childFailure } from './engine.helpers'
import type { OpenWorkflowEngineOptions } from './engine.types'

/** The workflow engine on OpenWorkflow with its SQLite backend; `stop` ends the worker. */
export async function createOpenWorkflowEngine({
  file,
  workflows,
  stepAttempts = 3,
  concurrency = 4
}: OpenWorkflowEngineOptions): Promise<WorkflowEngine & { stop(): Promise<void> }> {
  const backend = BackendSqlite.connect(file)
  const ow = new OpenWorkflow({ backend })
  const retryPolicy = { maximumAttempts: stepAttempts }
  const defined = new Map<string, ReturnType<typeof ow.defineWorkflow<unknown, unknown>>>()
  for (const [name, body] of Object.entries(workflows)) {
    defined.set(
      name,
      ow.defineWorkflow<unknown, unknown>({ name }, ({ input, step, run }) => {
        const steps: Step = {
          run: (stepName, fn) => step.run({ name: stepName, retryPolicy }, fn),
          child: async <T>(
            workflow: string,
            childInput: unknown,
            stepName: string
          ): Promise<ChildResult<T>> => {
            const child = defined.get(workflow)
            if (!child) throw new Error(`Unknown workflow "${workflow}"`)
            try {
              return {
                ok: true,
                value: (await step.runWorkflow(child.workflow.spec, childInput, { name: stepName })) as T
              }
            } catch (error) {
              const failure = childFailure(error)
              if (failure === undefined) throw error
              return { ok: false, error: failure }
            }
          }
        }
        return body(input, steps, { id: run.id })
      })
    )
  }
  // Open runs resume: what they produce lands in the hub's tables. Runs of a workflow the hub no
  // longer has (the Mastra-era ids) would only fail, so they are canceled.
  for (const status of ['pending', 'running', 'sleeping'] as const) {
    for (const run of (await backend.listWorkflowRuns({ status, limit: 1000 })).data) {
      if (!defined.has(run.workflowName)) await ow.cancelWorkflowRun(run.id)
    }
  }
  const worker = ow.newWorker({ concurrency })
  await worker.start()

  return {
    async start(workflow, input) {
      const definition = defined.get(workflow)
      if (!definition) throw new Error(`Unknown workflow "${workflow}"`)
      const handle = await definition.run(input)
      return handle.workflowRun.id
    },
    async get(runId): Promise<RunState | undefined> {
      const run = await backend.getWorkflowRun({ workflowRunId: runId })
      if (!run) return undefined
      const status = STATUS[run.status] ?? 'failed'
      return status === 'failed' ? { status, error: run.error?.message ?? 'The run failed' } : { status }
    },
    async cancel(runId) {
      try {
        await ow.cancelWorkflowRun(runId)
      } catch (error) {
        // OpenWorkflow refuses to cancel a finished run; for the hub that cancel is simply done.
        const run = await backend.getWorkflowRun({ workflowRunId: runId })
        if (!run || !['succeeded', 'completed', 'failed', 'canceled'].includes(run.status)) throw error
      }
    },
    async stop() {
      await worker.stop()
      await backend.stop()
    }
  }
}
