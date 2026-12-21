import type { Category } from './categories';

/** Path prefix the blog is served under, always with a trailing slash. */
const base = import.meta.env.BASE_URL.replace(/\/*$/, '/');

/** Top-level paths that belong to other pages and must not be article slugs. */
export const reservedSlugs = new Set([
  '404',
  'archive',
  'category',
  'de',
  'en',
  'imprint',
  'keystatic',
  'privacy',
  'rss',
  'tag',
]);

/**
 * Builds an internal URL below the configured base path.
 * Pages need a trailing slash: `withBase('archive/')` -> `/blog/archive/`.
 */
export function withBase(path = ''): string {
  return base + path.replace(/^\/+/, '');
}

export const postPath = (slug: string) => withBase(`${slug}/`);
export const categoryPath = (category: Category) =>
  withBase(`category/${category}/`);
export const tagPath = (tag: string) => withBase(`tag/${slugify(tag)}/`);

/** "Value 4 Value" -> "value-4-value", "Björk" -> "bjork" */
export function slugify(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}
