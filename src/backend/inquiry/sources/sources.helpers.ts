import type { ZodType } from 'zod'
import type { LlmTool } from '../../ports/llm'
import { DEFAULT_SPECIALIST_SECTION, type SpecialistSource, type WebSearchSource } from '../../ports/research'
import type { InquirySource } from '../conversation/conversation.types'
import {
  ENTRY_TOOL_DESCRIPTION,
  ENTRY_TOOL_NAME,
  SEARCH_TOOL_DESCRIPTION,
  SEARCH_TOOL_NAME,
  WEB_SEARCH_LIMIT,
  WEB_SEARCH_LIMIT_MESSAGE,
  WEB_SEARCH_TOOL_DESCRIPTION,
  WEB_SEARCH_TOOL_NAME
} from './sources.constants'
import { researchEntrySchema, researchQuerySchema, webResearchQuerySchema } from './sources.schema'
import type { ResearchQuery, SourceRegistry } from './sources.types'

/** The canonical http or https URL, or nothing when it is not one. */
function httpUrlOf(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  if (!trimmed) return undefined
  try {
    const { protocol } = new URL(trimmed)
    return protocol === 'http:' || protocol === 'https:' ? trimmed : undefined
  } catch {
    return undefined
  }
}

/** The numbering of one question: each distinct accepted URL gets the next number. */
export function createSourceRegistry(): SourceRegistry {
  const byUrl = new Map<string, InquirySource>()
  const sources: InquirySource[] = []
  return {
    numberFor({ title, url, consultedAt, kind = 'specialist' }) {
      const accepted = httpUrlOf(url)
      if (!accepted) return undefined
      const existing = byUrl.get(accepted)
      if (existing) return existing.number
      const source: InquirySource = {
        number: sources.length + 1,
        title,
        url: accepted,
        kind,
        ...(consultedAt ? { consultedAt } : {})
      }
      sources.push(source)
      byUrl.set(accepted, source)
      return source.number
    },
    all: () => [...sources]
  }
}

/** The result of a normal lookup that found nothing, keeping the suggested next lookup when present. */
function notFoundResult(nextLookup: string | undefined): { outcome: 'not_found'; nextLookup?: string } {
  return { outcome: 'not_found', ...(nextLookup ? { nextLookup } : {}) }
}

/** The `number` field of a result, omitted when the result has no accepted URL. */
function numbered(number: number | undefined) {
  return number === undefined ? {} : { number }
}

/** A specialist lookup's answer before the sources numbered so far are added. */
type LookupAnswer =
  | { outcome: 'not_found'; nextLookup?: string }
  | { outcome: 'found'; results: unknown[] }
  | { outcome: 'found'; entries: unknown[] }

/** One specialist tool over one source and one question's numbering. */
function specialistTool(
  name: string,
  description: string,
  input: ZodType<ResearchQuery>,
  registry: SourceRegistry,
  lookup: (input: ResearchQuery, signal?: AbortSignal) => Promise<LookupAnswer>
): LlmTool<ResearchQuery> {
  return {
    name,
    description,
    input,
    async run(queryInput, signal) {
      const result = await lookup(queryInput, signal)
      return result.outcome === 'not_found' ? result : { ...result, sources: registry.all() }
    }
  }
}

/** The search tool over one source and one question's numbering. */
export function searchTool(source: SpecialistSource, registry: SourceRegistry): LlmTool<ResearchQuery> {
  return specialistTool(
    SEARCH_TOOL_NAME,
    SEARCH_TOOL_DESCRIPTION,
    researchQuerySchema,
    registry,
    async ({ query }, signal) => {
      const result = await source.search(query, signal)
      if (result.outcome === 'not_found') return notFoundResult(result.nextLookup)
      const results = result.hits.map((hit) => ({
        ...numbered(registry.numberFor({ title: hit.title, url: hit.url })),
        title: hit.title,
        ...(hit.snippet ? { snippet: hit.snippet } : {}),
        ...(hit.nextLookup ? { nextLookup: hit.nextLookup } : {})
      }))
      return { outcome: 'found', results }
    }
  )
}

/** The read-entry tool over one source and one question's numbering. */
export function entryTool(source: SpecialistSource, registry: SourceRegistry): LlmTool<ResearchQuery> {
  return specialistTool(
    ENTRY_TOOL_NAME,
    ENTRY_TOOL_DESCRIPTION,
    researchEntrySchema,
    registry,
    async ({ query, section }, signal) => {
      const result = await source.entry(query, signal, section ?? DEFAULT_SPECIALIST_SECTION)
      if (result.outcome === 'not_found') return notFoundResult(result.nextLookup)
      const entries = result.entries.map((entry) => ({
        ...numbered(
          registry.numberFor({
            title: entry.title,
            url: entry.url,
            ...(entry.consultedAt ? { consultedAt: entry.consultedAt } : {})
          })
        ),
        title: entry.title,
        text: entry.text,
        ...(entry.consultedAt ? { consultedAt: entry.consultedAt } : {})
      }))
      return { outcome: 'found', entries }
    }
  )
}

/** The open-web search tool over one source and one question's numbering, capped per question. */
export function webSearchTool(web: WebSearchSource, registry: SourceRegistry): LlmTool<ResearchQuery> {
  let searches = 0
  return {
    name: WEB_SEARCH_TOOL_NAME,
    description: WEB_SEARCH_TOOL_DESCRIPTION,
    input: webResearchQuerySchema,
    async run({ query }, signal) {
      if (searches >= WEB_SEARCH_LIMIT) throw new Error(WEB_SEARCH_LIMIT_MESSAGE)
      searches += 1
      const result = await web.search(query, signal)
      if (result.outcome === 'not_found') return { outcome: 'not_found' }
      const results = result.hits.map((hit) => ({
        ...numbered(registry.numberFor({ title: hit.title, url: hit.url, kind: 'web' })),
        title: hit.title,
        ...(hit.snippet ? { snippet: hit.snippet } : {})
      }))
      return { outcome: 'found', results, sources: registry.all() }
    }
  }
}
