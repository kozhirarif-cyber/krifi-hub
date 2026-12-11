import 'server-only'

/**
 * Small in-memory rate limiter for forms. It resets when the server restarts and
 * is per-instance on serverless hosting, so it slows down abuse rather than
 * stopping it; a shared store (e.g. Upstash) can replace it later.
 */
const hits = new Map<string, number[]>()

export function allow(key: string, limit = 5, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs)
  if (recent.length >= limit) {
    hits.set(key, recent)
    return false
  }
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) hits.clear()
  return true
}
