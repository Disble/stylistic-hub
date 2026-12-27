import type { VoiceModel } from '../model'
import type { Transcriber } from '../transcriber'

/** What the voice IPC serves. */
export interface VoiceServices {
  model: Pick<VoiceModel, 'status' | 'download' | 'cancel' | 'onStatus' | 'removeRetired'>
  transcriber: Pick<Transcriber, 'prepare' | 'transcribe'>
}
