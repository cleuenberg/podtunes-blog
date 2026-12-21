import { getCollection, type CollectionEntry } from 'astro:content';
import { defaultLang, type Lang } from '@/i18n/ui';
import { slugify } from './paths';

export type Post = CollectionEntry<'posts'>;

/** All articles of one language, newest first. Undated drafts come first. */
export async function getPosts(lang: Lang = defaultLang): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => data.lang === lang);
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
