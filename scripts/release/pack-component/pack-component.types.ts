import type { Component } from '../../../src/shared/signing/documents'

/** What `component.json` says about a release besides what packing measures, and where it is written. */
export type ReleaseOptions = Pick<
  Component,
  'id' | 'kind' | 'version' | 'channel' | 'requires' | 'provides' | 'releaseNotes'
> & {
  /** Where `component.json` and `component.json.sig` (and the zip) are written. */
  out: string
}

/** A directory to pack as a zip. */
export type PackOptions = ReleaseOptions & {
  /** The directory whose files the zip holds, at its root. */
  dir: string
}

/** One file to describe as it is. */
export type FileOptions = ReleaseOptions & {
  /** The artifact itself, such as the hub installer. */
  file: string
}
