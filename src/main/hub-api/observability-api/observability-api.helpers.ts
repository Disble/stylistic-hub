import { z } from 'zod'

/** `path` with the values that are given as its query; a value that is undefined is left out, and no query leaves the path as it is. */
export function withQuery(path: string, values: object): string {
  const query = new URLSearchParams()
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) query.set(name, String(value as string | number))
  }
  const text = query.toString()
  return text === '' ? path : `${path}?${text}`
}

/** The answer of a list: one page and how many items match in all. */
export const pageOf = <T extends z.ZodType, E extends z.ZodRawShape = Record<never, never>>(
  item: T,
  extra?: E
) => z.object({ items: z.array(item), total: z.number().int(), ...(extra ?? ({} as E)) })

/** The answer of a route that gives rows. */
export const rowsOf = <T extends z.ZodType>(row: T) => z.object({ rows: z.array(row) })
