/** The part of Pi's `models.json` the hub reads and writes; other keys are kept as they are. */
export interface ModelsFile {
  providers?: Record<string, { baseUrl?: string; models?: { id: string }[] } & Record<string, unknown>>
  [key: string]: unknown
}
