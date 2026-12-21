import { z } from 'zod'

/** The switches as the server answers them. */
export const DeveloperSwitchesSchema = z.object({ metrics: z.boolean(), experiments: z.boolean() })

/** The part of the agent connection the server knows: when the latest request arrived. */
export const AgentActivitySchema = z.object({ lastRequestAt: z.string().nullable() })
