import type { SpecialistSection } from './research.constants'

/** One candidate a specialist search can point the model at. */
export interface SpecialistSearchHit {
  title: string
  /** Canonical http or https address, when the source returned one. */
  url?: string
  snippet?: string
  /** A command or term suggested to continue the lookup. */
  nextLookup?: string
}

/** One entry a specialist lookup returned, with the text the model may cite. */
export interface SpecialistEntry {
  title: string
  /** Canonical http or https address, when the source returned one. */
  url?: string
  text: string
  /** When the source says it was consulted, as it reports it. */
  consultedAt?: string
}

/** What a specialist search found: hits, or a normal empty result. */
export type SpecialistSearchResult =
  { outcome: 'found'; hits: SpecialistSearchHit[] } | { outcome: 'not_found'; nextLookup?: string }

/** What reading one specialist entry found: entries, or a normal empty result. */
export type SpecialistEntryResult =
  { outcome: 'found'; entries: SpecialistEntry[] } | { outcome: 'not_found'; nextLookup?: string }

/** A specialist source of normative information the investigator may consult through tools. */
export interface SpecialistSource {
  search(query: string, signal?: AbortSignal): Promise<SpecialistSearchResult>
  /** Opens one entry of the given RAE section; `dpd` when the section is omitted. */
  entry(term: string, signal?: AbortSignal, section?: SpecialistSection): Promise<SpecialistEntryResult>
}

/** One candidate an open-web search can point the model at. */
export interface WebSearchHit {
  title: string
  /** http or https address the source returned, when it returned a usable one. */
  url?: string
  snippet?: string
}

/** What searching the open web found: hits, or a normal empty result. */
export type WebSearchResult = { outcome: 'found'; hits: WebSearchHit[] } | { outcome: 'not_found' }

/** Open-web search the investigator may consult only for a question whose author allowed it. */
export interface WebSearchSource {
  search(query: string, signal?: AbortSignal): Promise<WebSearchResult>
}
