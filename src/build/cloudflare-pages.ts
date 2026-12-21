import { copyFile, writeFile } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';

/**
 * Prepares `dist/` for Cloudflare Pages. The site itself is built into
 * `dist/blog/`, so paths on pages.dev and behind the Worker are identical.
 */
export function cloudflarePagesOutput(): AstroIntegration {
  return {
    name: 'podtunes:cloudflare-pages-output',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = new URL('../', dir);
        // pages.dev copies must never be indexed; the Worker removes this header
        // again for podtunes.app. Canonical URLs point to podtunes.app anyway.
        await writeFile(
          new URL('_headers', root),
          [
            'https://:project.pages.dev/*',
            '  X-Robots-Tag: noindex',
            '',
            'https://:version.:project.pages.dev/*',
            '  X-Robots-Tag: noindex',
            '',
            '/blog/_astro/*',
            '  Cache-Control: public, max-age=31536000, immutable',
            '',
          ].join('\n'),
        );
        // Only reachable on pages.dev: the Worker forwards nothing but /blog*.
        await writeFile(new URL('_redirects', root), '/ /blog/ 302\n');
        // With a top-level 404.html, Pages does not treat the site as a single-page app.
        await copyFile(new URL('404.html', dir), new URL('404.html', root));
        logger.info(
          'Wrote _headers, _redirects and 404.html for Cloudflare Pages',
        );
      },
    },
  };
}
