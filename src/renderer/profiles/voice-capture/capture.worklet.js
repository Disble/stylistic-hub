/* global AudioWorkletProcessor, registerProcessor */

// Runs in the audio rendering thread: hands the microphone's samples to the page in small batches, mixed to mono.
/** Samples handed over at a time: 64 ms at 16 kHz. */
const BATCH = 1024

/** Mixes the microphone to mono and posts it to the page in batches. */
class CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.batch = new Float32Array(BATCH)
    this.filled = 0
    // 'flush' sends what is left, then `null`, so the page knows the last samples arrived.
    this.port.onmessage = () => {
      if (this.filled > 0) this.port.postMessage(this.batch.slice(0, this.filled))
      this.filled = 0
      this.port.postMessage(null)
    }
  }

  process(inputs) {
    const channels = inputs[0]
    if (!channels || channels.length === 0) return true
    for (let i = 0; i < channels[0].length; i++) {
      let sum = 0
      for (const channel of channels) sum += channel[i]
      this.batch[this.filled++] = sum / channels.length
      if (this.filled === BATCH) {
        this.port.postMessage(this.batch.slice())
        this.filled = 0
      }
    }
    return true
  }
}

registerProcessor('voice-capture', CaptureProcessor)
