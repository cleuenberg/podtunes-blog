import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { defaultLang, useText } from '@/i18n/ui';
import type { Category } from './categories';
import { categoryPath, postPath, withBase } from './paths';
import { getPosts, isPublished } from './posts';
import { SITE_URL } from './site';

/** RSS feed of all published articles, or of one category. */
export async function feedResponse(context: APIContext, category?: Category) {
  const t = useText(defaultLang);
  // Feeds never contain drafts, not even in preview builds.
  const posts = (await getPosts())
    .filter(isPublished)
    .filter((post) => !category || post.data.category === category)
    .slice(0, 50);
  const site = context.site?.toString() ?? SITE_URL;
  return rss({
    title: category
      ? `${t.categories[category].label} – ${t.blogTitle}`
      : t.blogTitle,
    description: category
      ? t.categories[category].description
      : t.blogDescription,
    site: new URL(
      category ? categoryPath(category) : withBase(),
      site,
    ).toString(),
    trailingSlash: true,
    customData: `<language>${defaultLang}</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      link: new URL(postPath(post.id), site).toString(),
      pubDate: post.data.publishedAt,
      categories: [t.categories[post.data.category].label, ...post.data.tags],
    })),
  });
}
