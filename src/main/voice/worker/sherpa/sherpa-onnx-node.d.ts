/** The part of sherpa-onnx-node's API the voice worker uses (the package ships no type declarations). */
declare module 'sherpa-onnx-node' {
  interface OfflineStream {
    acceptWaveform(waveform: { samples: Float32Array; sampleRate: number }): void
  }

  interface OfflineRecognizer {
    createStream(): OfflineStream
    decode(stream: OfflineStream): void
    getResult(stream: OfflineStream): { text: string }
  }

  const sherpa: { OfflineRecognizer: new (config: unknown) => OfflineRecognizer }
  export default sherpa
}
