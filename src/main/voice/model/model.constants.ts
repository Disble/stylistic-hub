import type { ModelManifest } from './model.types'

/** The commit of the Parakeet Ultra repository the hub pins. */
const SPEECH_REVISION = '39eeb55181f0d354fd934f06e92fd8d5037fed8e'
/** The commit of the Silero VAD repository the hub pins. */
const VAD_REVISION = 'a9b2d61c20ae4ddf3644edb34969e8185a485448'

/** One pinned model per Hub release. Only the recognizer interprets its files. */
export const SPEECH_MANIFEST: ModelManifest = {
  id: `parakeet-ultra-${SPEECH_REVISION.slice(0, 12)}-${VAD_REVISION.slice(0, 12)}`,
  files: [
    {
      role: 'speech',
      name: 'parakeet-ultra-Q8_0.gguf',
      url: `https://huggingface.co/handy-computer/parakeet-ultra-gguf/resolve/${SPEECH_REVISION}/parakeet-ultra-Q8_0.gguf`,
      size: 740_363_168,
      sha256: '007a59761e9258779f189df396b50d12b83bb5b79e66df4b955c230d2f2a0a59'
    },
    {
      role: 'vad',
      name: 'silero-vad-v6.2-F32.gguf',
      url: `https://huggingface.co/handy-computer/silero-vad-v6.2-gguf/resolve/${VAD_REVISION}/silero-vad-v6.2-F32.gguf`,
      size: 1_241_056,
      sha256: '0d871a800c420fdd5d1b17a3aea4296d1c39608f0ff4a9295eb76457eb1c88e6'
    }
  ],
  // Hugging Face answers both files with a redirect to its CDN; any other host is refused.
  redirects: [{ origin: 'https://us.aws.cdn.hf.co', pathPrefix: '/xet-bridge-us/' }],
  // Parakeet TDT 0.6B v3 for sherpa-onnx, up to hub 1.15.
  retired: ['parakeet-tdt-0.6b-v3-int8-2bda32ec70b0']
}

/** Progress is published each time this share of the model arrived, not for every chunk. */
export const PROGRESS_STEP = 0.005
