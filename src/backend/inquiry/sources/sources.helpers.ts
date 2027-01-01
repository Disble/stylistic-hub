import type { LlmTool } from '../../ports/llm'
import type { SpecialistSource, WebSearchSource } from '../../ports/research'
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
import { researchQuerySchema, webResearchQuerySchema } from './sources.schema'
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
function notFoundResult(nextLookup: string | undefined) {
  return { outcome: 'not_found', ...(nextLookup ? { nextLookup } : {}) }
}

/** The `number` field of a result, omitted when the result has no accepted URL. */
function numbered(number: number | undefined) {
  return number === undefined ? {} : { number }
}

/** One specialist tool over one source and one question's numbering. */
function specialistTool<TFound extends { outcome: 'found' }>(
  name: string,
  description: string,
  registry: SourceRegistry,
  lookup: (
    query: string,
    signal?: AbortSignal
  ) => Promise<TFound | { outcome: 'not_found'; nextLookup?: string }>,
  foundOf: (found: TFound) => Record<string, unknown>
): LlmTool<ResearchQuery> {
  return {
    name,
    description,
    input: researchQuerySchema,
    async run({ query }, signal) {
      const result = await lookup(query, signal)
      if (result.outcome === 'not_found') return notFoundResult(result.nextLookup)
      return { outcome: 'found', ...foundOf(result), sources: registry.all() }
    }
  }
}

/** The search tool over one source and one question's numbering. */
export function searchTool(source: SpecialistSource, registry: SourceRegistry): LlmTool<ResearchQuery> {
  return specialistTool(
    SEARCH_TOOL_NAME,
    SEARCH_TOOL_DESCRIPTION,
    registry,
    source.search.bind(source),
    ({ hits }) => ({
      results: hits.map(({ title, url, snippet, nextLookup }) => ({
        ...numbered(registry.numberFor({ title, url })),
        title,
        ...(snippet ? { snippet } : {}),
        ...(nextLookup ? { nextLookup } : {})
      }))
    })
  )
}

/** The read-entry tool over one source and one question's numbering. */
export function entryTool(source: SpecialistSource, registry: SourceRegistry): LlmTool<ResearchQuery> {
  return specialistTool(
    ENTRY_TOOL_NAME,
    ENTRY_TOOL_DESCRIPTION,
    registry,
    source.entry.bind(source),
    ({ entries }) => ({
      entries: entries.map(({ title, url, text, consultedAt }) => ({
        ...numbered(registry.numberFor({ title, url, ...(consultedAt ? { consultedAt } : {}) })),
        title,
        text,
        ...(consultedAt ? { consultedAt } : {})
      }))
    })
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
