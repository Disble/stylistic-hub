import { Button, mergeClasses, ProgressBar, Spinner } from '@fluentui/react-components'
import { Dismiss12Regular } from '@fluentui/react-icons'
import { formatElapsed, WAVE_BARS } from '../use-voice-input'
import { PROBLEMS, useStyles } from './voice-strip.constants'
import { megabytes } from './voice-strip.helpers'
import type { VoiceStripProps } from './voice-strip.types'

/** What voice input is doing, over the message box: the download offer and its progress, the live recording, the transcription, or what went wrong. */
export function VoiceStrip({ input }: VoiceStripProps) {
  const styles = useStyles()
  const { phase } = input

  if (phase.kind === 'offer') {
    return (
      <div className={styles.strip} role="group" aria-label="Voice input needs a download">
        <p className={styles.text}>
          Voice runs on this computer. Download the speech model once ({megabytes(phase.totalBytes)} MB)?
        </p>
        <div className={styles.actions}>
          <Button size="small" appearance="primary" onClick={input.download}>
            Download
          </Button>
          <Button size="small" appearance="subtle" onClick={input.dismiss}>
            Not now
          </Button>
        </div>
      </div>
    )
  }

  if (phase.kind === 'downloading') {
    const known = phase.totalBytes > 0
    return (
      <div className={styles.strip} role="status">
        <div className={styles.progress}>
          <span>
            Downloading the speech model
            {known ? `: ${megabytes(phase.receivedBytes)} of ${megabytes(phase.totalBytes)} MB` : '…'}
          </span>
          <ProgressBar
            aria-label="Speech model download"
            thickness="medium"
            value={known ? phase.receivedBytes / phase.totalBytes : 0}
          />
        </div>
        <Button size="small" appearance="subtle" className={styles.actions} onClick={input.cancelDownload}>
          Cancel
        </Button>
      </div>
    )
  }

  if (phase.kind === 'recording') {
    const bars = Array.from(
      { length: WAVE_BARS },
      (_, i) => input.levels[i - (WAVE_BARS - input.levels.length)] ?? 0
    )
    return (
      <div className={styles.strip} role="status">
        <span className={styles.hidden}>
          Recording. Press the microphone button again to transcribe, or Escape to discard.
        </span>
        <span className={styles.dot} aria-hidden="true" />
        <div className={styles.wave} role="img" aria-label="Input level">
          {bars.map((level, i) => (
            <span
              key={i}
              className={styles.bar}
              style={{ height: `${Math.max(8, Math.round(level * 100))}%` }}
            />
          ))}
        </div>
        <span className={styles.time} aria-hidden="true">
          {formatElapsed(input.elapsedMs)}
        </span>
        <span className={styles.hint} aria-hidden="true">
          Esc discards
        </span>
      </div>
    )
  }

  if (phase.kind === 'preparing') {
    return (
      <div className={styles.strip} role="status">
        <Spinner
          size="extra-tiny"
          label="Preparing the speech model for this computer. This happens once…"
          labelPosition="after"
        />
      </div>
    )
  }

  if (phase.kind === 'transcribing') {
    return (
      <div className={styles.strip} role="status">
        <Spinner size="extra-tiny" label="Transcribing…" labelPosition="after" />
      </div>
    )
  }

  if (phase.kind === 'error') {
    const { what, next } = PROBLEMS[phase.problem]
    return (
      <div className={mergeClasses(styles.strip, styles.error)} role="alert">
        <p className={styles.text}>
          <span className={styles.what}>{what}</span>
          {next}
          {phase.reason && <span className={styles.reason}>{phase.reason}</span>}
        </p>
        <div className={styles.actions}>
          <Button size="small" appearance="secondary" onClick={input.toggle}>
            Try again
          </Button>
          <Button
            size="small"
            appearance="subtle"
            icon={<Dismiss12Regular />}
            aria-label="Dismiss"
            onClick={input.dismiss}
          />
        </div>
      </div>
    )
  }

  return null
}
