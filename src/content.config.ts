import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categories } from '@/lib/categories';
import { reservedSlugs } from '@/lib/paths';

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/*.{md,mdx}' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      description: z.string().min(1).max(160),
      slug: z
        .string()
        .regex(
          /^[a-z0-9]+(-[a-z0-9]+)*$/,
          'Use lowercase letters, digits and hyphens only',
        )
        .refine((slug) => !reservedSlugs.has(slug), {
          message: 'This slug is reserved for another page',
        }),
      category: z.enum(categories),
      tags: z.array(z.string().min(1)).default([]),
      lang: z.enum(['en', 'de']).default('en'),
      status: z.enum(['draft', 'review', 'published']).default('draft'),
      publishedAt: z.coerce.date().optional(),
      updatedAt: z.coerce.date().optional(),
      author: z.string().default('Christian Leuenberg'),
      aiAssisted: z.boolean().default(false),
      cover: z
        .object({
          src: image(),
          alt: z.string(),
          credit: z.string().optional(),
        })
        .optional(),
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
    }),
});

export const collections = { posts };
