import { warnOnce } from './podcast-index';

const APP = 'https://podtunes.app';

interface ResolveResult {
  found?: boolean;
  url?: string | null;
}

const resolved = new Map<string, Promise<string | undefined>>();

/**
 * Asks the app for the page of a release or track. The app's own /g/ links
 * redirect and lose query parameters, so the resolved page keeps the UTM tags.
 */
function resolveAppPath(
  feedGuid: string,
  itemGuid?: string,
): Promise<string | undefined> {
  const params = new URLSearchParams({ feedGuid });
  if (itemGuid) params.set('itemGuid', itemGuid);
  const key = params.toString();
  let path = resolved.get(key);
  if (!path) {
    path = fetch(`${APP}/api/public/resolve?${key}`, {
      signal: AbortSignal.timeout(10_000),
    })
      .then((r) => (r.ok ? (r.json() as Promise<ResolveResult>) : undefined))
      .then((result) => {
        if (!result?.found || !result.url) {
          warnOnce(
            `podtunes does not know feed ${feedGuid} yet, linking to /g/.`,
          );
          return undefined;
        }
        const url = new URL(result.url, APP);
        return url.pathname + url.search;
      })
      .catch(() => undefined);
    resolved.set(key, path);
  }
  return path;
}

/** Link into the app, as a path on the same domain, with UTM parameters. */
export async function appLink(options: {
  feedGuid: string;
  itemGuid?: string;
  campaign?: string;
}): Promise<string> {
  const { feedGuid, itemGuid, campaign } = options;
  const fallback = `/g/${encodeURIComponent(feedGuid)}${itemGuid ? `/${encodeURIComponent(itemGuid)}` : ''}`;
  const url = new URL(
    (await resolveAppPath(feedGuid, itemGuid)) ?? fallback,
    APP,
  );
  url.searchParams.set('utm_source', 'blog');
  url.searchParams.set('utm_medium', 'article');
  if (campaign) url.searchParams.set('utm_campaign', campaign);
  return url.pathname + url.search;
}

export function artistLink(artistId: string, campaign?: string): string {
  const params = new URLSearchParams({
    utm_source: 'blog',
    utm_medium: 'article',
  });
  if (campaign) params.set('utm_campaign', campaign);
  return `/artists/${encodeURIComponent(artistId)}?${params}`;
}
