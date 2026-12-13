/**
 * Wraps `compute` with a cache keyed by its argument. The cache is cleared once it holds `max`
 * entries, so a long-lived process (the hub's backend) stays bounded however many distinct words it
 * sees. `compute` must be deterministic: a cleared entry is computed again with the same result.
 */
export function memoize<T>(compute: (key: string) => T, max: number): (key: string) => T {
  const cache = new Map<string, T>()
  return (key) => {
    if (cache.has(key)) return cache.get(key) as T
    if (cache.size >= max) cache.clear()
    const value = compute(key)
    cache.set(key, value)
    return value
  }
}
