import { useState } from 'react'
import { usePipeline } from '../../pipeline'
import type { ModelRef } from '../retired-model-notice'
import { fieldHint, mixedPlaceholder, modelField, modelName } from './use-model-field.helpers'
import type { ModelConfirmation, ModelFieldInput } from './use-model-field.types'

/**
 * The "Model for every AI step" field: the model the AI steps share or "Mixed", what choosing does (set it
 * everywhere, ask first when the steps differ, or save the global model on an older server) and the
 * step models for the breakdown.
 */
export function useModelField({ models, global, run, saveGlobal, refresh }: ModelFieldInput) {
  const pipeline = usePipeline()
  const [pending, setPending] = useState<ModelRef | undefined>()
  const field = modelField(pipeline.state, global)

  const setEverywhere = (ref: ModelRef) =>
    run(async () => {
      await pipeline.setModelEverywhere(ref.provider, ref.id)
      refresh()
    })
  const choose = (provider: string, id: string) => {
    if (field.kind === 'mixed') setPending({ provider, id })
    else if (field.kind === 'uniform') setEverywhere({ provider, id })
    else run(() => saveGlobal(provider, id))
  }
  const confirmation: ModelConfirmation | undefined = pending && {
    model: modelName(models, pending),
    steps: field.kind === 'global' ? [] : field.steps.map((step) => step.title),
    onKeep: () => setPending(undefined),
    onConfirm: () => {
      setEverywhere(pending)
      setPending(undefined)
    }
  }

  return {
    field,
    picker: {
      model: field.kind === 'mixed' ? undefined : field.model,
      placeholder: field.kind === 'mixed' ? mixedPlaceholder(field.count) : undefined,
      hint: fieldHint(field),
      onChoose: choose
    },
    mixedSteps: field.kind === 'mixed' ? field.steps : undefined,
    confirmation,
    error: pipeline.error
  }
}
