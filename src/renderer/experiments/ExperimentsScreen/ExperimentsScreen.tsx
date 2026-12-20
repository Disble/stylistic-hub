import { useState } from 'react'
import { ExperimentPage } from '../experiment-page'
import { ExperimentsList } from '../experiments-list'

/**
 * The Experiments screen: the list of experiments the agent opened, and the page of the one the author opens from
 * it. Each is read from the server when it is shown, so coming back finds the experiment as the store keeps it.
 */
export function ExperimentsScreen() {
  const [openedId, setOpenedId] = useState<string>()
  return openedId ? (
    <ExperimentPage key={openedId} id={openedId} onBack={() => setOpenedId(undefined)} />
  ) : (
    <ExperimentsList onOpen={setOpenedId} />
  )
}
