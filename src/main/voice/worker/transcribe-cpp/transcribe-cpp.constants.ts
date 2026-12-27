/**
 * How Silero tells speech from silence. The 450 ms kept around speech is measured: over 50 Spanish recordings
 * (1,250 words), shorter margins added word errors (odd/tasks/parakeet-ultra.md L8).
 */
export const VAD_OPTIONS = { threshold: 0.3, minSpeechMs: 60, minSilenceMs: 100, speechPadMs: 450 }

/**
 * Silence decoded once while loading on a graphics card. The driver compiles the model at its first use and keeps
 * the result: 14.5 s on an RTX 5060 Ti, which the first dictation would wait for. Measured: after 13 s of silence
 * that dictation takes 0.2 s; 1 s or 5 s leave most of the wait (odd/tasks/parakeet-ultra.md L15).
 */
export const WARM_UP_SAMPLES = 13 * 16_000
