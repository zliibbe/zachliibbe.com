import { kv } from '@vercel/kv';

export const CACHE_TTL_SECONDS = 300; // 5 minutes, matches the rest of the site

const lastGoodKey = (key: string) => `${key}:last_good`;

async function safeGet<T>(key: string): Promise<T | null> {
  try {
    return await kv.get<T>(key);
  } catch (error) {
    console.warn(`KV get failed for ${key}:`, error);
    return null;
  }
}

async function safeSet<T>(key: string, value: T, ttl?: number): Promise<void> {
  try {
    if (ttl) {
      await kv.set(key, value, { ex: ttl });
    } else {
      await kv.set(key, value);
    }
  } catch (error) {
    console.warn(`KV set failed for ${key}:`, error);
  }
}

/**
 * Serve from a short-lived cache, refresh from the loader when it expires,
 * and fall back to the last successful result (kept without expiry) when
 * the loader fails, so an API outage never blanks the page.
 */
export async function cachedWithFallback<T>(
  key: string,
  loader: () => Promise<T>
): Promise<T> {
  const cached = await safeGet<T>(key);
  if (cached) return cached;

  try {
    const fresh = await loader();
    await safeSet(key, fresh, CACHE_TTL_SECONDS);
    await safeSet(lastGoodKey(key), fresh);
    return fresh;
  } catch (error) {
    console.error(`Loader failed for ${key}, trying last good copy:`, error);
    const lastGood = await safeGet<T>(lastGoodKey(key));
    if (lastGood) return lastGood;
    throw error;
  }
}
