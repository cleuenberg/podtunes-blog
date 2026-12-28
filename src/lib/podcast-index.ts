import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Small Podcast Index API client for build time.
 *
 * Responses are cached in `.cache/podcast-index/` so repeated builds do not run
 * into rate limits. When the API fails, an outdated cached answer is used
 * instead. Without credentials, only the cache is read.
 */

const API = 'https://api.podcastindex.org/api/1.0';
const USER_AGENT = 'podtunes-blog/1.0 (+https://podtunes.app/blog/)';

const env = (name: string): string | undefined =>
  (import.meta.env?.[name] as string | undefined) || process.env[name];

const cacheDir = path.resolve(
  env('PODCAST_INDEX_CACHE_DIR') ?? '.cache/podcast-index',
);
const maxAgeMs = Number(env('PODCAST_INDEX_CACHE_HOURS') ?? 24) * 3_600_000;

/** Prints each warning once per build, even if several pages embed the same feed. */
const warned = new Set<string>();
export function warnOnce(message: string): void {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`\x1b[33m[music]\x1b[0m ${message}`);
}

interface CacheEntry {
  savedAt: number;
  data: unknown;
}

async function readCache(file: string): Promise<CacheEntry | undefined> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as CacheEntry;
  } catch {
    return undefined;
  }
}

// One request at a time, with a short pause, to stay well inside rate limits.
let queue: Promise<unknown> = Promise.resolve();
const inFlight = new Map<string, Promise<unknown>>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function request(
  url: string,
  headers: Record<string, string>,
  as: 'json' | 'text',
): Promise<unknown> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(15_000),
    });
    if (response.ok) return as === 'json' ? response.json() : response.text();
    const retry = response.status === 429 || response.status >= 500;
    if (!retry || attempt === 3) {
      throw new Error(`HTTP ${response.status} for ${new URL(url).pathname}`);
    }
    await sleep(1000 * 2 ** attempt);
  }
}

function authHeaders(): Record<string, string> | undefined {
  const key = env('PODCAST_INDEX_KEY');
  const secret = env('PODCAST_INDEX_SECRET');
  if (!key || !secret) return undefined;
  const date = Math.floor(Date.now() / 1000).toString();
  return {
    'User-Agent': USER_AGENT,
    'X-Auth-Key': key,
    'X-Auth-Date': date,
    Authorization: createHash('sha1')
      .update(key + secret + date)
      .digest('hex'),
  };
}

/** GET a Podcast Index endpoint, e.g. `podcastIndexGet('/podcasts/byguid', { guid })`. */
export function podcastIndexGet<T>(
  endpoint: string,
  params: Record<string, string>,
): Promise<T | undefined> {
  const query = new URLSearchParams(params).toString();
  const id = `${endpoint}?${query}`;
  const pending = inFlight.get(id) ?? load(id, `${API}${id}`, 'json');
  inFlight.set(id, pending);
  return pending as Promise<T | undefined>;
}

/** Fetch a feed's RSS directly, for data the Podcast Index does not have. */
export function fetchFeed(url: string): Promise<string | undefined> {
  const id = `rss:${url}`;
  const pending = inFlight.get(id) ?? load(id, url, 'text');
  inFlight.set(id, pending);
  return pending as Promise<string | undefined>;
}

async function load(
  id: string,
  url: string,
  as: 'json' | 'text',
): Promise<unknown> {
  const file = path.join(
    cacheDir,
    `${createHash('sha1').update(id).digest('hex')}.json`,
  );
  const cached = await readCache(file);
  if (cached && Date.now() - cached.savedAt < maxAgeMs) return cached.data;

  const headers = as === 'text' ? { 'User-Agent': USER_AGENT } : authHeaders();
  if (!headers) {
    warnOnce(
      'PODCAST_INDEX_KEY and PODCAST_INDEX_SECRET are not set, music embeds use cached data or a simple card.',
    );
    return cached?.data;
  }

  const result = (queue = queue.then(async () => {
    await sleep(250);
    return request(url, headers, as);
  }));
  try {
    const data = await result;
    await mkdir(cacheDir, { recursive: true });
    await writeFile(file, JSON.stringify({ savedAt: Date.now(), data }));
    return data;
  } catch (error) {
    queue = Promise.resolve();
    warnOnce(
      `Request ${id} failed (${(error as Error).message})${cached ? ', using older cached data' : ''}.`,
    );
    return cached?.data;
  }
}
