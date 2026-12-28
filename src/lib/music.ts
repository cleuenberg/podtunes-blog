import { fetchFeed, podcastIndexGet, warnOnce } from './podcast-index';

export interface Track {
  guid: string;
  title: string;
  audioUrl?: string;
  duration?: number;
  image?: string;
  hasValue: boolean;
}

export interface Release {
  feedGuid: string;
  title: string;
  artist: string;
  image?: string;
  hasValue: boolean;
  tracks: Track[];
}

interface PiValue {
  destinations?: unknown[];
}

interface PiFeed {
  title?: string;
  author?: string;
  ownerName?: string;
  image?: string;
  artwork?: string;
  medium?: string;
  url?: string;
  value?: PiValue;
}

interface PiEpisode {
  guid?: string;
  title?: string;
  enclosureUrl?: string;
  duration?: number | null;
  image?: string;
  feedImage?: string;
  episode?: number | null;
  datePublished?: number;
  value?: PiValue;
}

const hasValue = (value?: PiValue) => !!value?.destinations?.length;
const clean = (text?: string) => text?.trim() || undefined;

function toTrack(episode: PiEpisode, feedHasValue: boolean): Track | undefined {
  if (!episode.guid || !episode.title) return undefined;
  return {
    guid: episode.guid,
    title: episode.title.trim(),
    audioUrl: clean(episode.enclosureUrl),
    duration: episode.duration ?? undefined,
    image: clean(episode.image) ?? clean(episode.feedImage),
    hasValue: hasValue(episode.value) || feedHasValue,
  };
}

/** Track numbers from a release's RSS, by item guid. */
async function trackNumbersFromFeed(url: string): Promise<Map<string, number>> {
  const numbers = new Map<string, number>();
  const xml = await fetchFeed(url);
  for (const item of xml?.split(/<item[\s>]/).slice(1) ?? []) {
    const guid = xmlText(item.match(/<guid[^>]*>([\s\S]*?)<\/guid>/)?.[1]);
    const number = item.match(
      /<(?:podcast|itunes):episode(?:\s[^>]*)?>\s*(\d+)/,
    )?.[1];
    if (guid && number) numbers.set(guid, Number(number));
  }
  return numbers;
}

/**
 * Album order: by track number. The Podcast Index lacks the numbers for some
 * releases although the feed has them, so the feed is asked next. Only without
 * a number for every track are they sorted by date, oldest first.
 */
async function inAlbumOrder(
  episodes: PiEpisode[],
  feedUrl?: string,
): Promise<PiEpisode[]> {
  const byNumber = (numberOf: (episode: PiEpisode) => number | undefined) =>
    episodes.every((episode) => numberOf(episode) !== undefined)
      ? episodes.toSorted((a, b) => numberOf(a)! - numberOf(b)!)
      : undefined;

  const fromIndex = byNumber((episode) => episode.episode ?? undefined);
  if (fromIndex) return fromIndex;
  if (feedUrl && episodes.length > 1) {
    const numbers = await trackNumbersFromFeed(feedUrl);
    const fromFeed = byNumber((episode) => numbers.get(episode.guid ?? ''));
    if (fromFeed) return fromFeed;
  }
  return episodes.toSorted(
    (a, b) => (a.datePublished ?? 0) - (b.datePublished ?? 0),
  );
}

const releases = new Map<string, Promise<Release | undefined>>();

/** Loads a release (album or single) by its podcast:guid at build time. */
export function getRelease(feedGuid: string): Promise<Release | undefined> {
  const guid = feedGuid.trim();
  let release = releases.get(guid);
  if (!release) {
    release = loadRelease(guid);
    releases.set(guid, release);
  }
  return release;
}

async function loadRelease(feedGuid: string): Promise<Release | undefined> {
  const [feedResponse, episodesResponse] = await Promise.all([
    podcastIndexGet<{ feed?: PiFeed | [] }>('/podcasts/byguid', {
      guid: feedGuid,
    }),
    podcastIndexGet<{ items?: PiEpisode[] }>('/episodes/bypodcastguid', {
      guid: feedGuid,
      max: '200',
    }),
  ]);
  const feed = feedResponse?.feed;
  if (!feed || Array.isArray(feed) || !feed.title) {
    if (feedResponse)
      warnOnce(`Feed ${feedGuid} was not found in the Podcast Index.`);
    return undefined;
  }
  const feedHasValue = hasValue(feed.value);
  if (feed.medium !== 'music') {
    // The blog is about music; a podcast GUID here is almost always a mistake.
    warnOnce(
      `Feed ${feedGuid} ("${feed.title}") is not a music feed (medium: ${feed.medium || 'none'}), showing a simple card.`,
    );
    return undefined;
  }
  const episodes = await inAlbumOrder(episodesResponse?.items ?? [], feed.url);
  const tracks = episodes
    .map((episode) => toTrack(episode, feedHasValue))
    .filter((track): track is Track => !!track);
  return {
    feedGuid,
    title: feed.title.trim(),
    artist: clean(feed.author) ?? clean(feed.ownerName) ?? '',
    image: clean(feed.artwork) ?? clean(feed.image),
    hasValue: feedHasValue || tracks.some((track) => track.hasValue),
    tracks,
  };
}

export interface Publisher {
  name?: string;
  image?: string;
}

const xmlText = (text?: string) =>
  text
    ?.replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')
    .replace(/&amp;/g, '&')
    .trim() || undefined;

/** Reads name and picture from a publisher feed's RSS. */
async function readPublisherFeed(url: string): Promise<Publisher | undefined> {
  const xml = await fetchFeed(url);
  if (!xml) return undefined;
  const channel = xml.split(/<item[\s>]/)[0] ?? xml;
  return {
    name: xmlText(channel.match(/<title>([\s\S]*?)<\/title>/)?.[1]),
    image: xmlText(
      channel.match(/<itunes:image[^>]*href="([^"]+)"/)?.[1] ??
        channel.match(/<image>[\s\S]*?<url>([\s\S]*?)<\/url>/)?.[1],
    ),
  };
}

const publishers = new Map<string, Promise<Publisher | undefined>>();

/**
 * Finds the artist behind a release: the release's own RSS links to the
 * artist's publisher feed (<podcast:remoteItem medium="publisher">), whose
 * image is the artist picture. Many publisher feeds are not in the Podcast
 * Index, so both feeds are read directly.
 */
export function getPublisherOfRelease(
  feedGuid: string,
): Promise<Publisher | undefined> {
  const guid = feedGuid.trim();
  let publisher = publishers.get(guid);
  if (!publisher) {
    publisher = (async () => {
      const response = await podcastIndexGet<{ feed?: PiFeed | [] }>(
        '/podcasts/byguid',
        { guid },
      );
      const feed = response?.feed;
      if (!feed || Array.isArray(feed) || !feed.url) return undefined;
      const xml = await fetchFeed(feed.url);
      const remote = xml
        ?.match(/<podcast:remoteItem\b[^>]*>/g)
        ?.find((tag) => /medium="publisher"/.test(tag));
      const url = remote?.match(/feedUrl="([^"]+)"/)?.[1];
      if (!url) {
        warnOnce(
          `Release ${guid} ("${feed.title}") does not name a publisher feed.`,
        );
        return undefined;
      }
      return readPublisherFeed(xmlText(url) ?? url);
    })();
    publishers.set(guid, publisher);
  }
  return publisher;
}

/** One track of a release. Without itemGuid, the first track. */
export async function getTrack(
  feedGuid: string,
  itemGuid?: string,
): Promise<{ release: Release; track: Track } | undefined> {
  const release = await getRelease(feedGuid);
  if (!release) return undefined;
  const track = itemGuid
    ? release.tracks.find((t) => t.guid === itemGuid.trim())
    : release.tracks[0];
  if (!track) {
    warnOnce(
      `Track ${itemGuid ?? '(first)'} was not found in feed ${feedGuid} ("${release.title}").`,
    );
    return undefined;
  }
  return { release, track };
}

/** "3:07" */
export function formatDuration(seconds?: number): string | undefined {
  if (!seconds || seconds < 1) return undefined;
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
