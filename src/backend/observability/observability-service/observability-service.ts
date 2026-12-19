import type { ObservabilityService, ObservabilityServiceDeps } from './observability-service.types'

/** Joins what the record holds with the hub database's analysis status and document titles. */
export function createObservabilityService({
  reader,
  analyses,
  documents
}: ObservabilityServiceDeps): ObservabilityService {
  const titleOf = (documentKey: string | null) =>
    documentKey === null ? null : (documents.get(documentKey)?.title ?? null)

  return {
    totals: (filter) => reader.totals(filter),
    async breakdown(filter, by) {
      const rows = await reader.breakdown(filter, by)
      return rows.map((row) => ({ ...row, title: by === 'document' ? titleOf(row.key) : null }))
    },
    series: (filter) => reader.series(filter),
    author: (filter) => reader.author(filter),

    async analyses(filter, query, paging) {
      const { items, total } = await reader.analyses(filter, query, paging)
      return {
        total,
        items: items.map((item) => {
          const known = analyses.get(item.analysisId)
          // An analysis kept from before the record has no step that names its document.
          const documentKey = item.documentKey ?? known?.documentId ?? null
          return { ...item, documentKey, status: known?.status ?? null, documentTitle: titleOf(documentKey) }
        })
      }
    },

    async requests(filter, query, paging) {
      const { items, ...sums } = await reader.requests(filter, query, paging)
      return { ...sums, items: items.map((item) => ({ ...item, documentTitle: titleOf(item.documentKey) })) }
    },

    async suggestions(filter, query, paging) {
      const { items, ...counts } = await reader.suggestions(filter, query, paging)
      return {
        ...counts,
        items: items.map((item) => ({ ...item, documentTitle: titleOf(item.documentKey) }))
      }
    },

    async analysis(analysisId) {
      const recorded = await reader.analysis(analysisId)
      const known = analyses.get(analysisId)
      if (!recorded && !known) return undefined
      const documentKey = recorded?.documentKey ?? known?.documentId ?? null
      return {
        analysisId,
        documentKey,
        spans: recorded?.spans ?? [],
        suggestions: recorded?.suggestions ?? [],
        status: known?.status ?? null,
        documentTitle: titleOf(documentKey)
      }
    }
  }
}
