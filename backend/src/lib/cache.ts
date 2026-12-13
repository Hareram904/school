import NodeCache from "node-cache";

export const appCache = new NodeCache({
  stdTTL: 300,
  checkperiod: 60,
  useClones: false,
});

export function invalidateCachePrefix(prefix: string): void {
  const keys = appCache.keys();
  const matching = keys.filter((k) => k.startsWith(prefix));
  if (matching.length > 0) {
    appCache.del(matching);
  }
}

export function invalidateAllAppCache(): void {
  appCache.flushAll();
}
