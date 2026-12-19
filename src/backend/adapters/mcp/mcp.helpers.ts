import type { CallToolResult } from '@modelcontextprotocol/server'

/** What a tool answers: the JSON of the read's answer, as the route of the same name gives it, as text. */
export async function answered(read: Promise<unknown>): Promise<CallToolResult> {
  try {
    return { content: [{ type: 'text', text: JSON.stringify(await read) }] }
  } catch (error) {
    return {
      isError: true,
      content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }]
    }
  }
}
