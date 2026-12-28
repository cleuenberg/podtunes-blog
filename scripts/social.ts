// Writes texts for Instagram and a short Nostr note to a file. Posts nothing.
//   pnpm social <slug>
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { slugify } from '../src/lib/slugify.ts';
import { loadPublished, type Article } from './lib/article.ts';

export function socialTexts({ data, url }: Article): string {
  const description = data.description.trim();
  const tags = [
    ...new Set(
      [...(data.tags ?? []), 'Value4Value', 'podtunes'].map(
        (tag) => `#${slugify(tag).replaceAll('-', '')}`,
      ),
    ),
  ].join(' ');
  const artists = data.artists ?? [];
  const names = artists.map(({ name }) => name).join(', ');
  const mentions = artists
    .map(({ name, npub }) => (npub ? `nostr:${npub}` : name))
    .join(', ');
  return [
    '=== Instagram ===',
    '',
    data.title,
    '',
    description,
    ...(names ? ['', `With ${names}`] : []),
    '',
    'Read it on the podtunes blog, link in bio.',
    '',
    tags,
    '',
    '',
    '=== Nostr note ===',
    '',
    `${data.title}`,
    '',
    description,
    ...(mentions ? ['', `With ${mentions}`] : []),
    '',
    url,
    '',
    tags,
    '',
  ].join('\n');
}

if (import.meta.main) {
  try {
    const article = await loadPublished(process.argv[2]);
    const file = path.resolve('social', `${article.slug}.txt`);
    const text = socialTexts(article);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text);
    console.log(`${text}\nSaved to ${path.relative('.', file)}, not posted.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
