import type { APIRoute, GetStaticPaths } from 'astro';
import { categories, type Category } from '@/lib/categories';
import { feedResponse } from '@/lib/feeds';

export const getStaticPaths = (() =>
  categories.map((category) => ({
    params: { category },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = (context) =>
  feedResponse(context, context.params.category as Category);
