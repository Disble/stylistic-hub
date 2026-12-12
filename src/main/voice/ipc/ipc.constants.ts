import { VOICE_MAX_RECORDING_MS, VOICE_SAMPLE_RATE } from '../protocol'

/** The most samples a recording holds, with a second to spare for the last buffer. */
export const MAX_SAMPLES = (VOICE_MAX_RECORDING_MS / 1000 + 1) * VOICE_SAMPLE_RATE
