import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categories } from '@/lib/categories';

// The file name is the article's slug: my-article.mdx -> /blog/my-article/
const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '*.mdx' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        description: z.string().min(1).max(160),
        category: z.enum(categories),
        tags: z.array(z.string().min(1)).default([]),
        lang: z.enum(['en', 'de']).default('en'),
        status: z.enum(['draft', 'review', 'published']).default('draft'),
        publishedAt: z.coerce.date().optional(),
        updatedAt: z.coerce.date().optional(),
        author: reference('authors').prefault('christian-leuenberg'),
        aiAssisted: z.boolean().default(false),
        cover: z.preprocess(
          // The editor saves an empty object when no image is chosen.
          (cover) =>
            cover && typeof cover === 'object' && 'src' in cover && cover.src
              ? cover
              : undefined,
          z
            .object({
              src: image(),
              alt: z.string().default(''),
              credit: z.string().optional(),
            })
            .optional(),
        ),
        artists: z
          .array(
            z.object({
              name: z.string(),
              feedGuid: z.string().optional(),
              publisherGuid: z.string().optional(),
              npub: z.string().optional(),
            }),
          )
          .optional(),
        sources: z
          .array(z.object({ title: z.string(), url: z.url() }))
          .optional(),
        disclosure: z.string().optional(),
        nostrEventId: z.string().optional(),
      })
      .refine((post) => post.status !== 'published' || post.publishedAt, {
        path: ['publishedAt'],
        message: 'Published articles need a publication date',
      }),
});

const authors = defineCollection({
  loader: glob({ base: './src/content/authors', pattern: '*.json' }),
  schema: z.object({
    name: z.string().min(1),
    url: z.url().optional(),
  }),
});

export const collections = { authors, posts };
