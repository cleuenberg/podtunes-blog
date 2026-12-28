import { getCollection, type CollectionEntry } from 'astro:content';
import { defaultLang, type Lang } from '@/i18n/ui';
import { slugify } from './slugify';
import { reservedSlugs } from './reserved-slugs';

export type Post = CollectionEntry<'posts'>;

/**
 * Drafts and articles in review are only visible in the dev server, in
 * Cloudflare preview builds and with SHOW_DRAFTS=true. Every other build shows
 * published articles only, so forgetting a setting never leaks a draft.
 */
const showDrafts =
  import.meta.env.DEV ||
  process.env.SHOW_DRAFTS === 'true' ||
  (process.env.CF_PAGES === '1' &&
    !!process.env.CF_PAGES_BRANCH &&
    process.env.CF_PAGES_BRANCH !== 'main');

export const isPublished = (post: Post) => post.data.status === 'published';

/**
 * All visible articles of one language, newest first. Undated ones come first.
 * Always use this instead of `getCollection('posts')`.
 */
export async function getPosts(lang: Lang = defaultLang): Promise<Post[]> {
  const posts = await getCollection(
    'posts',
    (post) => post.data.lang === lang && (showDrafts || isPublished(post)),
  );
  for (const { id } of posts) {
    if (reservedSlugs.has(id) || slugify(id) !== id) {
      throw new Error(
        `"${id}" is not a valid article slug. Rename src/content/posts/${id}.mdx.`,
      );
    }
  }
  const time = (post: Post) => post.data.publishedAt?.getTime() ?? Infinity;
  return posts.sort((a, b) =>
    time(a) === time(b)
      ? a.data.title.localeCompare(b.data.title)
      : time(b) - time(a),
  );
}

export interface TagGroup {
  slug: string;
  label: string;
  posts: Post[];
}

/** Groups articles by tag. Spellings with the same slug share one page. */
export function groupByTag(posts: Post[]): TagGroup[] {
  const groups = new Map<string, TagGroup>();
  for (const post of posts) {
    for (const label of post.data.tags) {
      const slug = slugify(label);
      const group = groups.get(slug) ?? { slug, label, posts: [] };
      if (!group.posts.includes(post)) group.posts.push(post);
      groups.set(slug, group);
    }
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}
