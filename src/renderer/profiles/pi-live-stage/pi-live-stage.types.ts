/** What the live stage takes. */
export interface PiLiveStageProps {
  /** The stage's label, as it reads while it runs. */
  label: string
  /** When it began, in ms since the epoch; absent when the hub does not know. */
  startedAt: number | undefined
}
