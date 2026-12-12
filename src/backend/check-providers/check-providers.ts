import { createChosenModel } from '../adapters/pi/pi-runtime'
import { checkProvider, pickModelPerProvider } from './check-providers.helpers'

/**
 * Validates forced-tool structured output against every provider signed in on this hub (S7):
 * one small request per provider, through the same adapter the workflows use: the model chosen on
 * the Provider screen for its provider, the cheapest of the others. Spends a few tokens per provider.
 * Returns the process exit code: 0 when every provider answered, 1 otherwise.
 */
export async function checkProviders(piDir: string): Promise<number> {
  const { runtime, getModel } = await createChosenModel(piDir)
  const perProvider = pickModelPerProvider(await runtime.getAvailable(), await getModel())
  if (perProvider.length === 0) {
    console.log(`No signed-in provider in ${piDir}. Sign in on the Provider screen first.`)
    return 1
  }

  const answered: boolean[] = []
  for (const model of perProvider) answered.push(await checkProvider(model, runtime))
  return answered.every(Boolean) ? 0 : 1
}
