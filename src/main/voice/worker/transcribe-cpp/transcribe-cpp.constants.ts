/**
 * How Silero tells speech from silence. The 450 ms kept around speech is measured: over 50 Spanish recordings
 * (1,250 words), shorter margins added word errors (odd/tasks/parakeet-ultra.md L8).
 */
export const VAD_OPTIONS = { threshold: 0.3, minSpeechMs: 60, minSilenceMs: 100, speechPadMs: 450 }
