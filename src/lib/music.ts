import { podcastIndexGet, warnOnce } from './podcast-index';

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

/** Album order: episode numbers if the feed has them, otherwise oldest first. */
function albumOrder(a: PiEpisode, b: PiEpisode): number {
  if (a.episode != null && b.episode != null) return a.episode - b.episode;
  return (a.datePublished ?? 0) - (b.datePublished ?? 0);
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
  const tracks = (episodesResponse?.items ?? [])
    .toSorted(albumOrder)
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
