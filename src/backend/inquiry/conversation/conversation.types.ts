/** A single editorial card and its fixed local excerpt, never the document or analysis history. */
interface InquiryContext {
  card: {
    id: string
    type: 'track-change' | 'comment-only'
    category: string
    severity?: 'low' | 'medium' | 'high' | undefined
    context: string
    anchor: string
    original?: string | undefined
    suggestedText?: string | undefined
    justification: string
  }
  surrounding: { before: string; after: string }
}

/** Only completed answers enter the next request. */
export interface InquiryTurn {
  question: string
  answer: string
}

/** The first request pins the context. Later questions refer to the thread only. */
export interface InquiryThread {
  id: string
  context: InquiryContext
  turns: InquiryTurn[]
}

/** A question: the first one brings the context, the next ones only name the thread. */
export type InquiryRequest = { question: string } & (InquiryContext | { threadId: string })
