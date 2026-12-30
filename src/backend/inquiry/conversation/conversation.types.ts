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

/** A source the investigator cited in one turn, numbered within that turn. */
export interface InquirySource {
  number: number
  title: string
  url: string
  kind: 'specialist' | 'web'
  consultedAt?: string | undefined
}

/** One tool call the investigator made while answering, as it happened. */
export interface InquiryActivity {
  tool: string
  query: string
  outcome: 'ok' | 'error'
  durationMs: number
}

/** Only completed answers enter the next request. */
export interface InquiryTurn {
  question: string
  answer: string
  sources?: InquirySource[]
  activity?: InquiryActivity[]
  webSuggested?: true | undefined
}

/** What the investigator gives back for one question, before the thread is stored. */
export interface InquiryAnswer {
  answer: string
  sources?: InquirySource[]
  activity?: InquiryActivity[]
  webSuggested?: true | undefined
}

/** The reply to one question: the conversation, the answer and what that turn used. */
export interface InquiryReply {
  threadId: string
  answer: string
  sources?: InquirySource[]
  activity?: InquiryActivity[]
  webSuggested?: true | undefined
}

/** The first request pins the context. Later questions refer to the thread only. */
export interface InquiryThread {
  id: string
  context: InquiryContext
  turns: InquiryTurn[]
}

/** A question: the first one brings the context, the next ones only name the thread; allowWeb covers one question only. */
export type InquiryRequest = { question: string; allowWeb?: true | undefined } & (
  InquiryContext | { threadId: string }
)
