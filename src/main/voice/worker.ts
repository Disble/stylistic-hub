import { runVoiceWorker } from './worker/run-worker'
import { createSherpaRecognizer } from './worker/sherpa'

// The voice worker's entry, run in an Electron utility process: the parent port is its only way in.
runVoiceWorker(process.parentPort, createSherpaRecognizer)
