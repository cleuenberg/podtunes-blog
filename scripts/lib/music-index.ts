// Data access for the editorial scripts. Runs in plain Node, outside Astro.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fetchFeed, podcastIndexGet } from '../../src/lib/podcast-index.ts';

export interface Feed {
  title: string;
  author?: string;
  ownerName?: string;
  description?: string;
  link?: string;
  url: string;
  podcastGuid: string;
  medium?: string;
  episodeCount?: number;
  newestItemPubdate?: number;
  dead?: number;
  value?: { destinations?: { name?: string; split?: number }[] };
}

export interface Episode {
  title: string;
  guid: string;
  description?: string;
  datePublished?: number;
  duration?: number;
}

export const UUID =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/** Every music feed the Podcast Index knows, by lower-case podcast:guid. */
export async function allMusicFeeds(): Promise<Map<string, Feed>> {
  const response = await podcastIndexGet<{ feeds?: Feed[] }>(
    '/podcasts/bymedium',
    { medium: 'music', max: '20000' },
  );
  return new Map(
    (response?.feeds ?? [])
      .filter((feed) => feed.podcastGuid && feed.title && !feed.dead)
      .map((feed) => [feed.podcastGuid.toLowerCase(), feed]),
  );
}

export async function feedByGuid(guid: string): Promise<Feed | undefined> {
  const response = await podcastIndexGet<{ feed?: Feed | [] }>(
    '/podcasts/byguid',
    { guid },
  );
  const feed = response?.feed;
  return feed && !Array.isArray(feed) && feed.title ? feed : undefined;
}

export async function episodesOf(guid: string): Promise<Episode[]> {
  const response = await podcastIndexGet<{ items?: Episode[] }>(
    '/episodes/bypodcastguid',
    { guid, max: '200', fulltext: '' },
  );
  return response?.items ?? [];
}

/** Feed guids of this week's podtunes chart, best position first. */
export async function chart(kind: 'tracks' | 'singles'): Promise<string[]> {
  const xml = await fetchFeed(`https://podtunes.app/api/public/charts/${kind}`);
  return [
    ...(xml ?? '').matchAll(/<podcast:remoteItem[^>]*feedGuid="([^"]+)"/g),
  ].map((match) => match[1]!.toLowerCase());
}

/** Feed guids that already appear in an article, published or not. */
export async function coveredFeeds(): Promise<Set<string>> {
  const dir = path.resolve('src/content/posts');
  const files = (await readdir(dir)).filter((name) => name.endsWith('.mdx'));
  const texts = await Promise.all(
    files.map((name) => readFile(path.join(dir, name), 'utf8')),
  );
  return new Set(
    texts.flatMap((text) => text.match(UUID) ?? []).map((g) => g.toLowerCase()),
  );
}

/**
 * Makes text from feeds safe to show in GitHub issues: no Markdown, links,
 * HTML or @mentions, and one line of limited length.
 */
export function plain(text = '', max = 120): string {
  const line = text
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const short =
    line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line;
  return short
    .replace(/[\\`*_{}[\]<>#|~]/g, '\\$&')
    .replace(/@/g, '@\u200b')
    .replace(/:\/\//g, ':\u200b//');
}
