import { z } from 'zod'

/** The investigator's answer; one with no text is refused. */
export const investigatorAnswerSchema = z.object({ answer: z.string().trim().min(1) })
