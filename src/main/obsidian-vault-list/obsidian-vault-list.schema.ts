import { z } from 'zod'

/** The part of `obsidian.json` the hub reads: `{ "vaults": { "<id>": { "path": "<absolute path>" } } }`. */
export const obsidianConfigSchema = z.object({
  vaults: z.record(z.string(), z.object({ path: z.string() }))
})
