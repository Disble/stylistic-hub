import { z } from 'zod'
import { ExperimentSummarySchema } from '../../../shared/experiments'

/** The experiments, with what their tests add up to. */
export const ExperimentListSchema = z.object({ experiments: z.array(ExperimentSummarySchema) })
