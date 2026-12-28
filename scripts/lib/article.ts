// Reads an article and turns it into plain Markdown for use outside the blog.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { mdxToMdast } from 'satteri';
import { parse } from 'yaml';
import { SITE_URL } from '../../src/lib/site.ts';
import { checkArticle } from '../check-articles.ts';

export interface Article {
  slug: string;
  file: string;
  source: string;
  body: string;
  url: string;
  data: {
    title: string;
    description: string;
    category: string;
    tags?: string[];
    status?: string;
    lang?: string;
    publishedAt?: string | Date;
    aiAssisted?: boolean;
    disclosure?: string;
    artists?: { name: string; npub?: string }[];
    nostrEventId?: string;
  };
}

/** Loads a published article, or fails with the reason why it is not ready. */
export async function loadPublished(slug = ''): Promise<Article> {
  if (!/^[a-z0-9-]+$/.test(slug)) {
    throw new Error('Give the slug of an article, e.g. how-to-boost.');
  }
  const file = path.resolve('src/content/posts', `${slug}.mdx`);
  const source = await readFile(file, 'utf8').catch(() => {
    throw new Error(`There is no article "${slug}".`);
  });
  const problems = checkArticle(source);
  if (problems.length > 0) {
    throw new Error(`"${slug}" ${problems.join(', ')}.`);
  }
  const [, frontmatter = '', body = ''] = source.match(
    /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/,
  )!;
  const data = parse(frontmatter) as Article['data'];
  if (data.status !== 'published') {
    throw new Error(`"${slug}" is not published yet.`);
  }
  const prefix = data.lang && data.lang !== 'en' ? `${data.lang}/` : '';
  const url = `${SITE_URL}/blog/${prefix}${slug}/`;
  return { slug, file, source, body, url, data };
}

/** Makes sure the article is live and returns its preview image. */
export async function checkLive(article: Article): Promise<string | undefined> {
  const response = await fetch(article.url, {
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(
      `${article.url} is not live yet (HTTP ${response.status}).`,
    );
  }
  const html = await response.text();
  return html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
}

interface Node {
  type: string;
  name?: string | null;
  url?: string;
  value?: string;
  position?: { start: { offset?: number }; end: { offset?: number } };
  attributes?: { name?: string; value?: unknown }[];
  children?: Node[];
}

const escape = (text: string) => text.replace(/[\\`*_[\]<>]/g, '\\$&');

/** Markdown without the blog's components and with absolute links. */
export function toMarkdown(body: string, articleUrl: string): string {
  const render = (node: Node): string => {
    const start = node.position!.start.offset!;
    const end = node.position!.end.offset!;
    const attribute = (name: string) => {
      const value = node.attributes?.find((a) => a.name === name)?.value;
      return typeof value === 'string' ? value : '';
    };

    if (node.name === 'Track' || node.name === 'Album') {
      const ids = [attribute('feedGuid'), attribute('itemGuid')].filter(
        Boolean,
      );
      const link = `${SITE_URL}/g/${ids.map(encodeURIComponent).join('/')}`;
      const title = attribute('title') || 'Listen on podtunes';
      return `🎵 [${escape(title)}](${link})`;
    }
    if (node.name === 'ArtistCard') {
      const guid = attribute('feedGuid');
      const name = escape(attribute('name'));
      return guid
        ? `**[${name}](${SITE_URL}/g/${encodeURIComponent(guid)})**`
        : `**${name}**`;
    }
    if (node.name === 'Callout') {
      const title = attribute('title');
      const blocks = (node.children ?? []).map((child) =>
        render(child).replace(/^ {2}/gm, ''),
      );
      return [...(title ? [`**${escape(title)}**`] : []), ...blocks]
        .join('\n\n')
        .replace(/^/gm, '> ')
        .replace(/ +$/gm, '');
    }
    // Images live in the repository, so other apps cannot load them.
    if (node.type === 'image') return '';

    // Everything else stays as written, except for the parts inside it.
    let text = '';
    let position = start;
    for (const child of node.children ?? []) {
      const from = child.position?.start.offset;
      if (from === undefined || from < position) continue;
      text += body.slice(position, from) + render(child);
      position = child.position!.end.offset!;
    }
    let rest = body.slice(position, end);
    if (
      (node.type === 'link' || node.type === 'definition') &&
      node.url &&
      !/^[a-z][a-z0-9+.-]*:/i.test(node.url)
    ) {
      const absolute = new URL(node.url, articleUrl).href;
      const at = rest.lastIndexOf(node.url);
      if (at >= 0) {
        rest = rest.slice(0, at) + absolute + rest.slice(at + node.url.length);
      }
    }
    return text + rest;
  };
  return render(mdxToMdast(body) as Node)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** The source with `nostrEventId` set, everything else untouched. */
export function withEventId(source: string, id: string): string {
  const line = `nostrEventId: ${JSON.stringify(id)}`;
  const end = source.indexOf('\n---', 3);
  const frontmatter = source.slice(0, end);
  const updated = /^nostrEventId:.*$/m.test(frontmatter)
    ? frontmatter.replace(/^nostrEventId:.*$/m, line)
    : `${frontmatter}\n${line}`;
  return updated + source.slice(end);
}
