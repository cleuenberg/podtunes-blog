// Collects topic ideas and prints them as a GitHub issue (Markdown, German).
// It writes no articles. Usage:
//   node --env-file-if-exists=.env scripts/research.ts [--previous <file>] [--out <file>]
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { boostsByFeed } from './lib/boosts.ts';
import {
  allMusicFeeds,
  chart,
  coveredFeeds,
  episodesOf,
  feedByGuid,
  plain,
  UUID,
  type Feed,
} from './lib/music-index.ts';

const REPO = process.env.GITHUB_REPOSITORY ?? 'cleuenberg/podtunes-blog';
const DAY = 86_400;
const now = Math.floor(Date.now() / 1000);

const { values } = parseArgs({
  options: { previous: { type: 'string' }, out: { type: 'string' } },
});

type Category = 'artists' | 'albums' | 'scene' | 'guides';
interface Idea {
  title: string;
  category: Category;
  reason: string;
  feeds: Feed[];
}

const nameOf = (feed: Feed) => feed.author || feed.ownerName || '';
const keyOf = (feed: Feed) => nameOf(feed).trim().toLowerCase();
const date = (unix?: number) =>
  unix
    ? new Date(unix * 1000).toLocaleDateString('de-DE', { timeZone: 'UTC' })
    : 'unbekannt';

/** ISO week number and its year. */
function isoWeek(day: Date): { week: number; year: number } {
  const d = new Date(
    Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()),
  );
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const year = d.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  return { week: Math.ceil(((+d - start) / 86_400_000 + 1) / 7), year };
}

// Issues from earlier weeks, so nothing is suggested twice.
const previous = values.previous ? await readFile(values.previous, 'utf8') : '';
const used = await coveredFeeds();
for (const guid of previous.match(UUID) ?? []) used.add(guid.toLowerCase());

const feeds = await allMusicFeeds();
if (feeds.size === 0) {
  throw new Error('The Podcast Index returned no music feeds.');
}
const [tracks, singles, boosts] = await Promise.all([
  chart('tracks'),
  chart('singles'),
  boostsByFeed(now - 14 * DAY),
]);

const ideas: Idea[] = [];
const names = new Set<string>();
function add(idea: Idea) {
  ideas.push(idea);
  for (const feed of idea.feeds) {
    names.add(keyOf(feed));
    used.add(feed.podcastGuid.toLowerCase());
  }
}
const isFree = (feed: Feed) =>
  !used.has(feed.podcastGuid.toLowerCase()) &&
  !!keyOf(feed) &&
  !names.has(keyOf(feed));

// 1. Listeners' favorites: boosted by the most people in the last two weeks.
const boosted = [...boosts]
  .filter(([guid, count]) => feeds.has(guid) && count.people >= 2)
  .toSorted(([, a], [, b]) => b.people - a.people || b.boosts - a.boosts);
for (const [guid, count] of boosted) {
  const feed = feeds.get(guid)!;
  if (!isFree(feed)) continue;
  add({
    title: `${nameOf(feed)}: ${feed.title}`,
    category: (feed.episodeCount ?? 1) >= 4 ? 'albums' : 'artists',
    reason: `In den letzten 14 Tagen haben ${count.people} Personen öffentlich auf Nostr dafür geboostet (${count.boosts} Boosts).`,
    feeds: [feed],
  });
  break;
}

// 2. Artists with the most places in this week's charts.
const byArtist = new Map<
  string,
  { places: number; best: number; feed: Feed }
>();
for (const list of [tracks, singles]) {
  list.forEach((guid, index) => {
    const feed = feeds.get(guid);
    if (!feed || !keyOf(feed)) return;
    const entry = byArtist.get(keyOf(feed));
    byArtist.set(keyOf(feed), {
      places: (entry?.places ?? 0) + 1,
      best: Math.min(entry?.best ?? Infinity, index + 1),
      feed: entry && entry.best <= index + 1 ? entry.feed : feed,
    });
  });
}
const releasesOf = (key: string) =>
  [...feeds.values()].filter((feed) => keyOf(feed) === key);
let artists = 0;
for (const [key, entry] of [...byArtist].toSorted(
  ([, a], [, b]) => b.places - a.places || a.best - b.best,
)) {
  if (artists === 2) break;
  const releases = releasesOf(key);
  if (!isFree(entry.feed) || releases.length < 2) continue;
  add({
    title: `Porträt: ${nameOf(entry.feed)}`,
    category: 'artists',
    reason: `${entry.places} Plätze in den aktuellen podtunes-Charts, bester Platz ${entry.best}, ${releases.length} Veröffentlichungen im Podcast Index.`,
    feeds: [
      entry.feed,
      ...releases.filter((feed) => feed !== entry.feed).slice(0, 3),
    ],
  });
  artists++;
}

// 3. New albums: every track is recent, so it is not an old, updated feed.
const recent = [...feeds.values()]
  .filter(
    (feed) =>
      (feed.episodeCount ?? 0) >= 4 &&
      (feed.episodeCount ?? 0) <= 30 &&
      (feed.newestItemPubdate ?? 0) > now - 30 * DAY &&
      (feed.newestItemPubdate ?? 0) <= now,
  )
  .toSorted((a, b) => b.newestItemPubdate! - a.newestItemPubdate!);
let albums = 0;
for (const feed of recent.slice(0, 40)) {
  if (albums === 3) break;
  if (!isFree(feed)) continue;
  const episodes = await episodesOf(feed.podcastGuid);
  const oldest = Math.min(...episodes.map((e) => e.datePublished ?? 0));
  if (episodes.length < 4 || oldest < now - 60 * DAY) continue;
  const details = await feedByGuid(feed.podcastGuid);
  add({
    title: `Neues Album: ${feed.title} von ${nameOf(feed)}`,
    category: 'albums',
    reason: `Veröffentlicht am ${date(feed.newestItemPubdate)}, ${episodes.length} Titel, ${details?.value?.destinations?.length ? 'kann geboostet werden' : 'im Podcast Index ohne Value-Block'}.`,
    feeds: [feed],
  });
  albums++;
}

// 4. One scene topic from the numbers.
const { week, year } = isoWeek(new Date());
const newFeeds = [...feeds.values()].filter(
  (feed) =>
    (feed.newestItemPubdate ?? 0) > now - 7 * DAY &&
    (feed.newestItemPubdate ?? 0) <= now,
).length;
add({
  title: `Charts-Rückblick KW ${week}/${year}`,
  category: 'scene',
  reason: `${newFeeds} Music-Feeds mit neuen Titeln in den letzten 7 Tagen, dazu die aktuellen Track- und Single-Charts.`,
  // No feeds here: they would count as used. Drafts get the charts anyway.
  feeds: [],
});

// 5. The next guide from scripts/guide-ideas.json that was not suggested yet.
const guides = JSON.parse(
  await readFile(new URL('./guide-ideas.json', import.meta.url), 'utf8'),
) as string[];
const guide = guides.find((title) => !previous.includes(plain(title)));
if (guide) {
  add({
    title: guide,
    category: 'guides',
    reason: 'Dauerthema aus `scripts/guide-ideas.json`.',
    feeds: [],
  });
}

function requestLink(idea: Idea): string {
  const body = [
    `Kategorie: ${idea.category}`,
    `Thema: ${idea.title}`,
    '',
    'Feeds:',
    ...idea.feeds.map((feed) => `- ${feed.podcastGuid}`),
    '',
    'Hinweise für den Entwurf:',
    '',
  ].join('\n');
  const query = new URLSearchParams({
    title: `Entwurf: ${idea.title}`,
    labels: 'entwurf',
    body,
  });
  return `https://github.com/${REPO}/issues/new?${query}`;
}

const output = [
  `# Themenvorschläge KW ${week}/${year}`,
  '',
  'Automatisch gesammelt, noch keine Artikel. **„Entwurf anfordern“** öffnet ein vorausgefülltes Issue. Erst wenn du es absendest, schreibt Claude einen Entwurf.',
  '',
  'Vorher kurz prüfen: Klingt es gut? Trägt der Release in podtunes ein KI-Label? Hast du eine persönliche Verbindung dazu?',
  ...ideas.flatMap((idea, index) => [
    '',
    `## ${index + 1}. ${plain(idea.title)}`,
    '',
    `**Kategorie:** ${idea.category}`,
    '',
    idea.reason,
    '',
    ...idea.feeds.map(
      (feed) =>
        `- ${plain(feed.title, 80)} – ${plain(nameOf(feed), 60)}: [in podtunes](https://podtunes.app/g/${encodeURIComponent(feed.podcastGuid)}), \`${feed.podcastGuid.replace(/[^\w-]/g, '')}\``,
    ),
    ...(idea.feeds.length ? [''] : []),
    `[Entwurf anfordern](${requestLink(idea)})`,
  ]),
  '',
].join('\n');

if (values.out) await writeFile(values.out, output);
else console.log(output);
console.error(
  `${ideas.length} ideas from ${feeds.size} music feeds, ${boosts.size} boosted feeds.`,
);
