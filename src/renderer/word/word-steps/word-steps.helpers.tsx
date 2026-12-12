import type { WordStatus } from '../../../shared/bridge'
import { wordReady } from '../../hub-state'
import type { WordStep } from './word-steps.types'

/** The three steps between this hub and Stylistic in the user's documents. */
export function wordSteps(status: WordStatus, address: string, mono: string): WordStep[] {
  return [
    {
      title: 'Trust this computer’s certificate',
      done: status.caTrusted,
      body: 'Word only loads add-ins over HTTPS. Windows asks you once to trust the Stylistic certificate, which only vouches for this computer.'
    },
    {
      title: 'Add Stylistic to Word',
      done: status.addinRegistered,
      body: (
        <>
          Lists the add-in in Word for your Windows user, served from <span className={mono}>{address}</span>.
          No admin rights needed.
        </>
      )
    },
    {
      title: 'Open a document in Word',
      done: wordReady(status),
      body: 'Stylistic is on the Home tab of every document, including the ones you already have. Each time Word starts, the hub loads it; Word may show a second window for about a second while it does. Keep the hub running in the tray: it starts with Windows.'
    }
  ]
}
