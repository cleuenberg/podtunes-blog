// Writes the facts a draft may use: data of the feeds named in an issue.
// Usage: node --env-file-if-exists=.env scripts/feed-facts.ts <issue.md> <out.json>
import { readFile, writeFile } from 'node:fs/promises';
import { fetchFeed } from '../src/lib/podcast-index.ts';
import {
  chart,
  episodesOf,
  feedByGuid,
  UUID,
  type Feed,
} from './lib/music-index.ts';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: feed-facts.ts <issue> <out>');
const issue = await readFile(input, 'utf8');
const guids = [
  ...new Set((issue.match(UUID) ?? []).map((guid) => guid.toLowerCase())),
].slice(0, 10);

const text = (html = '') =>
  html
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
const day = (unix?: number) =>
  unix ? new Date(unix * 1000).toISOString().slice(0, 10) : undefined;

/** Credits and AI hints that only the feed itself has. */
function fromRss(xml = '') {
  const persons = [
    ...xml.matchAll(/<podcast:person([^>]*)>([\s\S]*?)<\/podcast:person>/g),
  ].map(([, attributes, name]) => ({
    name: text(name),
    role: attributes?.match(/role="([^"]*)"/)?.[1],
  }));
  return {
    credits: [
      ...new Map(persons.map((p) => [`${p.name}|${p.role}`, p])).values(),
    ],
    notes: [...xml.matchAll(/<podcast:txt[^>]*>[\s\S]*?<\/podcast:txt>/g)]
      .map(([tag]) => tag.slice(0, 300))
      .slice(0, 10),
  };
}

const summary = (feed: Feed) => ({
  feedGuid: feed.podcastGuid,
  title: feed.title,
  artist: feed.author || feed.ownerName,
  medium: feed.medium,
});

const feeds = [];
for (const guid of guids) {
  const feed = await feedByGuid(guid);
  if (!feed) {
    feeds.push({ feedGuid: guid, error: 'not found in the Podcast Index' });
    continue;
  }
  const [episodes, xml] = await Promise.all([
    episodesOf(guid),
    fetchFeed(feed.url),
  ]);
  feeds.push({
    ...summary(feed),
    description: text(feed.description).slice(0, 4000),
    website: feed.link,
    feedUrl: feed.url,
    podtunes: `https://podtunes.app/g/${guid}`,
    paidWhenBoosted: feed.value?.destinations?.map(({ name, split }) => ({
      name,
      split,
    })),
    ...fromRss(xml),
    tracks: episodes.map((episode) => ({
      itemGuid: episode.guid,
      title: episode.title,
      description: text(episode.description).slice(0, 600) || undefined,
      published: day(episode.datePublished),
      seconds: episode.duration,
    })),
  });
}

const charts: Record<string, unknown> = {};
if (/\bscene\b/.test(issue)) {
  for (const kind of ['tracks', 'singles'] as const) {
    const top = (await chart(kind)).slice(0, 10);
    charts[kind] = await Promise.all(
      top.map(async (guid, index) => {
        const feed = await feedByGuid(guid);
        return { position: index + 1, ...(feed && summary(feed)) };
      }),
    );
  }
}

await writeFile(
  output,
  JSON.stringify(
    { collectedAt: day(Date.now() / 1000), feeds, charts },
    null,
    2,
  ),
);
console.log(`Facts for ${feeds.length} feeds written to ${output}`);
