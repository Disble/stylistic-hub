import type { ModelManifest } from './model.types'

/** The Hugging Face repository of the int8 export. */
const REPOSITORY = 'handy-computer/parakeet-ultra-gguf'
/** The commit of that repository the hub pins. */
const REVISION = '39eeb55181f0d354fd934f06e92fd8d5037fed8e'

/** One pinned model per Hub release. Only the recognizer interprets its files. */
export const SPEECH_MANIFEST: ModelManifest = {
  id: `parakeet-ultra-${REVISION.slice(0, 12)}`,
  baseUrl: `https://huggingface.co/${REPOSITORY}/resolve/${REVISION}`,
  files: [
    {
      role: 'speech',
      name: 'parakeet-ultra-Q8_0.gguf',
      size: 740_363_168,
      sha256: '007a59761e9258779f189df396b50d12b83bb5b79e66df4b955c230d2f2a0a59'
    }
  ],
  redirects: [
    { origin: 'https://huggingface.co', pathPrefix: `/api/resolve-cache/models/${REPOSITORY}/${REVISION}/` },
    { origin: 'https://us.aws.cdn.hf.co', pathPrefix: '/xet-bridge-us/' }
  ],
  // Parakeet TDT 0.6B v3 for sherpa-onnx, up to hub 1.15.
  retired: ['parakeet-tdt-0.6b-v3-int8-2bda32ec70b0']
}

/** Progress is published each time this share of the model arrived, not for every chunk. */
export const PROGRESS_STEP = 0.005
