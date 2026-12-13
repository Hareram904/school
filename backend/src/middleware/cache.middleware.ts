import { NextFunction, Response } from "express";
import { appCache } from "../lib/cache";
import { AuthenticatedRequest } from "./auth.middleware";

interface CacheOptions {
  prefix: string;
  ttlSeconds?: number;
  scopeByUser?: boolean;
}

export function cacheResponse(options: CacheOptions) {
  const { prefix, ttlSeconds = 300, scopeByUser = false } = options;

  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (req.method !== "GET") {
      next();
      return;
    }

    const userScope = scopeByUser
      ? `:u=${req.user?.id ?? "anon"}:r=${req.user?.activeRole ?? "none"}`
      : "";
    const cacheKey = `${prefix}${userScope}:${req.originalUrl}`;

    const cached = appCache.get(cacheKey);
    if (cached !== undefined) {
      res.setHeader("X-Cache", "HIT");
      res.json(cached);
      return;
    }

    res.setHeader("X-Cache", "MISS");
    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        appCache.set(cacheKey, body, ttlSeconds);
      }
      return originalJson(body);
    }) as Response["json"];

    next();
  };
}
