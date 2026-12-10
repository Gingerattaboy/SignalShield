import type { Request, Response, NextFunction } from 'express';
import type { ResearchInvestigation } from '../src/shared/types';

interface RateLimitBucket {
  timestamps: number[];
}

const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 25;
const buckets = new Map<string, RateLimitBucket>();

export function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = buckets.get(ip) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < RATE_WINDOW_MS);

  if (bucket.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    res.status(429).json({
      error: 'Rate limit exceeded. Please wait up to 60 seconds before submitting another request.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  bucket.timestamps.push(now);
  buckets.set(ip, bucket);

  // Periodic bounded cleanup
  if (buckets.size > 500) {
    for (const [k, b] of buckets.entries()) {
      if (b.timestamps.every((t) => now - t >= RATE_WINDOW_MS)) {
        buckets.delete(k);
      }
    }
  }
  next();
}

interface CacheEntry {
  investigation: ResearchInvestigation;
  expiresAt: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const researchCache = new Map<string, CacheEntry>();

export function buildResearchCacheKey(
  companyName: string,
  symbol: string,
  claimQuery: string,
  mode: string
): string {
  return [
    mode.toLowerCase(),
    companyName.trim().toLowerCase(),
    symbol.trim().toUpperCase(),
    claimQuery.trim().toLowerCase().replace(/\s+/g, ' '),
  ].join('|');
}

export function getCachedResearch(key: string): ResearchInvestigation | null {
  const entry = researchCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    researchCache.delete(key);
    return null;
  }
  return { ...entry.investigation, cached: true };
}

export function setCachedResearch(key: string, investigation: ResearchInvestigation): void {
  if (researchCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = researchCache.keys().next().value;
    if (oldestKey) researchCache.delete(oldestKey);
  }
  researchCache.set(key, {
    investigation,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export function getCacheStats(): { entries: number; maxEntries: number; ttlMinutes: number } {
  const now = Date.now();
  for (const [k, entry] of researchCache.entries()) {
    if (now > entry.expiresAt) {
      researchCache.delete(k);
    }
  }
  return {
    entries: researchCache.size,
    maxEntries: MAX_CACHE_ENTRIES,
    ttlMinutes: CACHE_TTL_MS / 60_000,
  };
}
