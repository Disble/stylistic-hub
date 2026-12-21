import { useState } from 'react'
import { DatasetsList } from '../datasets-list'
import { RecordedAnalysis } from '../recorded-analysis'
import type { DatasetsScreenProps, OpenedAnalysis } from './datasets-screen.types'

/**
 * The Datasets screen: the list of recorded analyses, kept (hidden) with what it loaded while the author reads the
 * analysis opened from it, with its suggestions and the detail of each. The breadcrumbs lead back.
 */
export function DatasetsScreen({ onOpenExperiment }: DatasetsScreenProps = {}) {
  const [opened, setOpened] = useState<OpenedAnalysis>()
  return (
    <>
      <div style={{ display: opened ? 'none' : 'contents' }}>
        <DatasetsList onOpen={setOpened} />
      </div>
      {opened && (
        <RecordedAnalysis
          key={opened.analysisId}
          opened={opened}
          onBack={() => setOpened(undefined)}
          onStartExperiment={onOpenExperiment}
        />
      )}
    </>
  )
}
