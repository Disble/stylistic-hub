import type { Api, Model } from '@earendil-works/pi-ai'
import { createPiLlm } from '../adapters/pi/pi-llm'
import type { createChosenModel } from '../adapters/pi/pi-runtime'
import { providerCheckSchema } from './check-providers.schema'

/** One model per signed-in provider: the chosen one for its provider, else the cheapest. */
export function pickModelPerProvider(
  models: readonly Model<Api>[],
  chosen: Model<Api> | undefined
): Model<Api>[] {
  const cheapestFirst = [...models].sort(
    (a, b) => a.cost.input + a.cost.output - (b.cost.input + b.cost.output)
  )
  return cheapestFirst
    .filter((model, index) => cheapestFirst.findIndex((other) => other.provider === model.provider) === index)
    .map((model) => (chosen?.provider === model.provider ? chosen : model))
}

/** Sends one small structured call through `model` and prints PASS or FAIL; true when it answered. */
export async function checkProvider(
  model: Model<Api>,
  runtime: Awaited<ReturnType<typeof createChosenModel>>['runtime']
): Promise<boolean> {
  // The standard tier, so a PASS or FAIL says what the provider does without fast mode, which would otherwise retry a failure at the standard tier.
  const llm = createPiLlm({ stream: (m, c, o) => runtime.stream(m, c, o), getModel: async () => model })
  try {
    const answer = await llm.structuredCall({
      system: 'You are a Spanish copy editor.',
      prompt: 'Revisa: "Ayer fuistes al mercado."',
      schema: providerCheckSchema,
      temperature: 0
    })
    console.log(`PASS ${model.provider}/${model.id} (${model.api}): ${JSON.stringify(answer)}`)
    return true
  } catch (error) {
    console.log(
      `FAIL ${model.provider}/${model.id} (${model.api}): ${error instanceof Error ? error.message : String(error)}`
    )
    return false
  }
}
