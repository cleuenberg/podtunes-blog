import { makeHandler } from '@keystatic/astro/api';
import type { APIRoute } from 'astro';
import config from '../../keystatic.config';
import { ORIGINAL_URL_HEADER } from './header';

export const prerender = false;

const handler = makeHandler({ config });

export const ALL: APIRoute = (context) => {
  const original = context.request.headers.get(ORIGINAL_URL_HEADER);
  if (!original) return new Response('Not found', { status: 404 });
  const request = new Request(
    new URL(original, context.url.origin),
    context.request,
  );
  return handler({ ...context, request });
};
