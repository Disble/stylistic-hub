/** The payload as a plain object, or nothing when Pi built something else. */
function objectOf(payload: unknown): Record<string, unknown> | undefined {
  return payload !== null && typeof payload === 'object' && !Array.isArray(payload)
    ? (payload as Record<string, unknown>)
    : undefined
}

/** A rewrite that merges `change` into the object that sits under `key` in the payload (created when absent). */
export function mergedInto(key: string | undefined, change: Record<string, unknown>) {
  return (payload: unknown): unknown => {
    const body = objectOf(payload)
    if (!body) return undefined
    if (key === undefined) return { ...body, ...change }
    return { ...body, [key]: { ...objectOf(body[key]), ...change } }
  }
}
