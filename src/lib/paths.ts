/** Path prefix the blog is served under, always with a trailing slash. */
const base = import.meta.env.BASE_URL.replace(/\/*$/, '/');

/**
 * Builds an internal URL below the configured base path.
 * Pages need a trailing slash: `withBase('archive/')` -> `/blog/archive/`.
 */
export function withBase(path = ''): string {
  return base + path.replace(/^\/+/, '');
}
