// Limiteur en mémoire (fenêtre glissante). Suffisant pour une instance unique ;
// à remplacer par Redis / Postgres si l'application tourne sur plusieurs instances.
const g = globalThis as unknown as { __capRate?: Map<string, number[]> };
const buckets: Map<string, number[]> = g.__capRate ?? (g.__capRate = new Map<string, number[]>());

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= max) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (v.every((t) => now - t >= windowMs)) buckets.delete(k);
  }
  return true;
}
