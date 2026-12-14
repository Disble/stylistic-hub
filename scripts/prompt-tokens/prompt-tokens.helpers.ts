import { z } from 'zod'
import { portableStylisticWorkflowOutputSchema } from '../../src/backend/analysis/schemas'

/** The correction answer schema as the JSON the model receives with every correction call. */
export function correctionSchemaJson(): string {
  return JSON.stringify(z.toJSONSchema(portableStylisticWorkflowOutputSchema))
}
