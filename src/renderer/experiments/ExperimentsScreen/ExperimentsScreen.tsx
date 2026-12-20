import { useState } from 'react'
import { CanvasScreen } from '../canvas-screen'
import { ExperimentPage } from '../experiment-page'
import { ExperimentsList } from '../experiments-list'

/**
 * The Experiments screen: the list of experiments the agent opened, the page of the one the author opens from it,
 * and that experiment's canvas. Each is read from the server when it is shown, so coming back finds the experiment as
 * the store keeps it.
 */
export function ExperimentsScreen() {
  const [openedId, setOpenedId] = useState<string>()
  const [canvasOpen, setCanvasOpen] = useState(false)
  if (!openedId) return <ExperimentsList onOpen={setOpenedId} />
  const toList = () => {
    setCanvasOpen(false)
    setOpenedId(undefined)
  }
  return canvasOpen ? (
    <CanvasScreen key={openedId} id={openedId} onList={toList} onBack={() => setCanvasOpen(false)} />
  ) : (
    <ExperimentPage key={openedId} id={openedId} onBack={toList} onOpenCanvas={() => setCanvasOpen(true)} />
  )
}
