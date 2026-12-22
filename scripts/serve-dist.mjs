// Serves dist/ like Cloudflare Pages does, for smoke tests and Lighthouse:
// /blog/foo/ → dist/blog/foo/index.html, unknown paths → 404.html with status 404.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const root = path.resolve('dist');
const port = Number(process.env.PORT ?? 4400);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.xml': 'application/xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

async function file(p) {
  try {
    const info = await stat(p);
    if (info.isDirectory()) return file(path.join(p, 'index.html'));
    return p;
  } catch {
    return undefined;
  }
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost');
  const target = path.join(root, decodeURIComponent(pathname));
  if (!target.startsWith(root)) {
    res.writeHead(400).end();
    return;
  }
  // Pages adds the trailing slash for directories.
  if (!pathname.endsWith('/') && !path.extname(pathname)) {
    const dir = await file(target);
    if (dir?.endsWith('index.html')) {
      res.writeHead(308, { Location: `${pathname}/` }).end();
      return;
    }
  }
  const found = await file(target);
  const served = found ?? path.join(root, 'blog/404.html');
  res.writeHead(found ? 200 : 404, {
    'Content-Type': types[path.extname(served)] ?? 'application/octet-stream',
  });
  createReadStream(served).pipe(res);
}).listen(port, () =>
  console.log(`Serving dist/ at http://localhost:${port}/blog/`),
);
