/** The limits and signal under which one dlexa process runs. */
export interface DlexaProcessOptions {
  timeout: number
  maxBuffer: number
  signal?: AbortSignal
}

/** What one dlexa process wrote to stdout. */
export interface DlexaProcessOutput {
  stdout: string
}

/** Runs the dlexa executable without a shell; replaceable so tests execute no real binary. */
export type DlexaProcessRunner = (
  executable: string,
  args: readonly string[],
  options: DlexaProcessOptions
) => Promise<DlexaProcessOutput>

/** How to reach the dlexa executable, and the process runner that runs it. */
export interface DlexaSourceOptions {
  executable: string
  run?: DlexaProcessRunner
}
