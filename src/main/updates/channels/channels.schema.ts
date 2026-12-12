import { z } from 'zod'

/** The two channels the Server screen chooses. */
export const targetSchema = z.enum(['server', 'hub'])

/** The components whose channel the Server screen chooses. */
export type ChannelTarget = z.infer<typeof targetSchema>
