import type { ModelManifest } from './model.types'

/** The Hugging Face repository of the int8 export. */
const REPOSITORY = 'csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8'
/** The commit of that repository the hub pins. */
const REVISION = '2bda32ec70b097a55adaa07d9a7173915b43cc78'

/**
 * NVIDIA Parakeet TDT 0.6B v3 (CC-BY-4.0), int8 export for sherpa-onnx by csukuangfj, at a fixed Hugging Face
 * commit. Sizes and digests were read from the files of that commit. Hugging Face answers the small file with a
 * same-origin redirect and the large ones with a redirect to its CDN; any other host is refused.
 */
export const PARAKEET_MANIFEST: ModelManifest = {
  id: `parakeet-tdt-0.6b-v3-int8-${REVISION.slice(0, 12)}`,
  baseUrl: `https://huggingface.co/${REPOSITORY}/resolve/${REVISION}`,
  files: [
    {
      name: 'encoder.int8.onnx',
      size: 652_184_281,
      sha256: 'acfc2b4456377e15d04f0243af540b7fe7c992f8d898d751cf134c3a55fd2247'
    },
    {
      name: 'decoder.int8.onnx',
      size: 11_845_275,
      sha256: '179e50c43d1a9de79c8a24149a2f9bac6eb5981823f2a2ed88d655b24248db4e'
    },
    {
      name: 'joiner.int8.onnx',
      size: 6_355_277,
      sha256: '3164c13fc2821009440d20fcb5fdc78bff28b4db2f8d0f0b329101719c0948b3'
    },
    {
      name: 'tokens.txt',
      size: 93_939,
      sha256: 'd58544679ea4bc6ac563d1f545eb7d474bd6cfa467f0a6e2c1dc1c7d37e3c35d'
    }
  ],
  redirects: [
    { origin: 'https://huggingface.co', pathPrefix: `/api/resolve-cache/models/${REPOSITORY}/${REVISION}/` },
    { origin: 'https://us.aws.cdn.hf.co', pathPrefix: '/xet-bridge-us/' }
  ]
}

/** Redirects followed for one file before the download fails. */
export const MAX_REDIRECTS = 5

/** Progress is published each time this share of the model arrived, not for every chunk. */
export const PROGRESS_STEP = 0.005
