// Checks articles for things the content schema cannot see.
//   node scripts/check-articles.ts                 all articles
//   node scripts/check-articles.ts --draft <file>  a new draft, with stricter rules
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { mdxToMdast } from 'satteri';
import { parse } from 'yaml';
import { reservedSlugs } from '../src/lib/reserved-slugs.ts';

const COMPONENTS = new Set(['Album', 'ArtistCard', 'Callout', 'Track']);

interface Node {
  type: string;
  name?: string | null;
  url?: string;
  attributes?: { type: string; value?: unknown }[];
  children?: Node[];
}

/**
 * MDX runs code at build time, so articles may only use Markdown and the
 * blog's own components with plain text attributes. This reads the syntax tree
 * of the parser that Astro uses, because text patterns are easy to get around.
 */
function checkNode(node: Node, problems: string[]): void {
  if (node.type === 'mdxjsEsm') {
    problems.push('contains an import or export');
  } else if (/^mdx(Flow|Text)Expression$/.test(node.type)) {
    problems.push('contains curly braces (MDX code)');
  } else if (/^mdxJsx(Flow|Text)Element$/.test(node.type)) {
    if (!COMPONENTS.has(node.name ?? '')) {
      problems.push(`uses <${node.name ?? ''}>`);
    }
    for (const { type, value } of node.attributes ?? []) {
      if (type !== 'mdxJsxAttribute' || (value && typeof value === 'object')) {
        problems.push(`uses code in an attribute of <${node.name ?? ''}>`);
      }
    }
  } else if (node.url !== undefined) {
    const scheme = node.url.match(/^\s*([a-z][a-z0-9+.-]*):/i)?.[1];
    if (scheme && !/^(https?|mailto)$/i.test(scheme)) {
      problems.push(`links to a ${scheme}: address`);
    }
    // Images from other servers would send readers' data there.
    if (node.type === 'image' && /^\s*(https?:|\/\/)/i.test(node.url)) {
      problems.push('embeds an image from another server');
    }
  }
  for (const child of node.children ?? []) checkNode(child, problems);
}

function checkBody(body: string, problems: string[]): void {
  try {
    checkNode(mdxToMdast(body) as Node, problems);
  } catch (error) {
    problems.push(`is not valid MDX: ${(error as Error).message}`);
  }
}

/** Problems of one article. */
export function checkArticle(
  source: string,
  { draft = false, slug = '' } = {},
): string[] {
  const parts = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!parts) return ['has no frontmatter'];
  const [, frontmatter = '', body = ''] = parts;
  // Astro ends the frontmatter at the first of these, so they must not differ.
  if (/^\s*(---|\+\+\+)/m.test(frontmatter)) {
    return ['has a second separator in the frontmatter'];
  }

  let data: Record<string, unknown>;
  try {
    data = (parse(frontmatter) ?? {}) as Record<string, unknown>;
  } catch (error) {
    return [`has invalid frontmatter: ${(error as Error).message}`];
  }

  const problems: string[] = [];
  if (data.status === 'published' && /\bTODO\b/.test(source)) {
    problems.push('is published but still contains TODO');
  }
  checkBody(body, problems);

  if (draft) {
    if (data.status !== 'draft') problems.push('must have status: draft');
    if (data.aiAssisted !== true) problems.push('must have aiAssisted: true');
    for (const name of ['publishedAt', 'nostrEventId', 'cover']) {
      if (name in data) problems.push(`must not set ${name}`);
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || reservedSlugs.has(slug)) {
      problems.push('has an invalid file name');
    }
  }
  return [...new Set(problems)];
}

async function main() {
  const [flag, file] = process.argv.slice(2);
  const draft = flag === '--draft';
  const dir = path.resolve('src/content/posts');
  const files = draft
    ? [path.resolve(file!)]
    : (await readdir(dir))
        .filter((name) => name.endsWith('.mdx'))
        .map((name) => path.join(dir, name));

  let failed = false;
  for (const name of files) {
    const slug = path.basename(name, '.mdx');
    const source = await readFile(name, 'utf8');
    for (const problem of checkArticle(source, { draft, slug })) {
      failed = true;
      console.error(`${path.basename(name)} ${problem}`);
    }
  }
  if (failed) process.exit(1);
  console.log(`check-articles: ${files.length} article(s), all fine`);
}

if (import.meta.main) await main();
