// Checks the built site in dist/ for problems a normal build does not catch.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve('dist');
const blog = path.join(dist, 'blog');
const SITE = 'https://podtunes.app';
const errors = [];
const fail = (message) => errors.push(message);

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}
const exists = (p) =>
  stat(p).then(
    () => true,
    () => false,
  );

// Cloudflare Pages files at the root, the site below /blog.
for (const name of ['_headers', '_redirects', '404.html']) {
  if (!(await exists(path.join(dist, name)))) fail(`dist/${name} is missing`);
}
const headers = await readFile(path.join(dist, '_headers'), 'utf8').catch(
  () => '',
);
if (!/pages\.dev\/\*\n\s+X-Robots-Tag: noindex/.test(headers)) {
  fail('dist/_headers does not mark pages.dev as noindex');
}

const files = await walk(blog);
const pages = files.filter((f) => f.endsWith('.html'));
const urlOf = (f) =>
  '/' +
  path
    .relative(dist, f)
    .replace(/index\.html$/, '')
    .split(path.sep)
    .join('/');

const indexable = [];
for (const page of pages) {
  const html = await readFile(page, 'utf8');
  const url = urlOf(page);
  const noindex = /<meta name="robots" content="noindex"/.test(html);
  if (!url.endsWith('404.html') && !noindex) indexable.push(url);

  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!url.endsWith('404.html') && canonical !== `${SITE}${url}`) {
    fail(`${url}: canonical is ${canonical}, expected ${SITE}${url}`);
  }
  for (const tag of ['og:title', 'og:description', 'og:image']) {
    if (!html.includes(`property="${tag}"`)) fail(`${url}: ${tag} is missing`);
  }
  // Internal links and assets must exist in the build.
  for (const [, ref] of html.matchAll(/(?:href|src)="(\/blog\/[^"#?]*)/g)) {
    const target = path.join(dist, ref);
    if (
      !(await exists(target)) &&
      !(await exists(path.join(target, 'index.html')))
    ) {
      fail(`${url}: broken link ${ref}`);
    }
  }
  for (const [, json] of html.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
  )) {
    try {
      JSON.parse(json);
    } catch {
      fail(`${url}: invalid JSON-LD`);
    }
  }
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  if (image && !(await exists(path.join(dist, image.replace(SITE, ''))))) {
    fail(`${url}: Open Graph picture ${image} was not built`);
  }
}

// The sitemap lists exactly the indexable pages.
const sitemap = await readFile(path.join(blog, 'sitemap-0.xml'), 'utf8').catch(
  () => '',
);
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
  m[1].replace(SITE, ''),
);
for (const url of indexable)
  if (!listed.includes(url)) fail(`sitemap is missing ${url}`);
const showDrafts = process.env.SHOW_DRAFTS === 'true';
if (!showDrafts) {
  for (const url of listed) {
    if (!indexable.includes(url))
      fail(`sitemap lists ${url}, which is not indexable`);
  }
}

// Feeds: well-formed enough, absolute links, never drafts.
for (const feed of files.filter((f) => f.endsWith('rss.xml'))) {
  const xml = await readFile(feed, 'utf8');
  if (!xml.startsWith('<?xml') || !xml.includes('</rss>'))
    fail(`${urlOf(feed)} is not RSS`);
  for (const [, link] of xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)) {
    const page = path.join(dist, link.replace(SITE, ''), 'index.html');
    const html = await readFile(page, 'utf8').catch(() => '');
    if (!html) fail(`${urlOf(feed)} links to missing ${link}`);
    else if (html.includes('content="noindex"'))
      fail(`${urlOf(feed)} contains draft ${link}`);
  }
}

if (errors.length) {
  console.error(
    `check-build: ${errors.length} problem(s)\n- ${errors.join('\n- ')}`,
  );
  process.exit(1);
}
console.log(
  `check-build: ${pages.length} pages, ${indexable.length} indexable, all fine`,
);
