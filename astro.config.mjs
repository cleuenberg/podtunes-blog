// @ts-check
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { cloudflarePagesOutput } from './src/build/cloudflare-pages.ts';
import { localEditor } from './src/editor/integration.ts';

export default defineConfig({
  site: 'https://podtunes.app',
  // The blog is served below the app's domain by a Cloudflare Worker.
  base: '/blog',
  trailingSlash: 'always',
  output: 'static',
  // Served below /blog on pages.dev too, so every path is the same everywhere.
  outDir: './dist/blog',
  i18n: {
    // English lives at /blog/…, German can be added later at /blog/de/….
    locales: ['en', 'de'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  // Music covers come from any host and are downloaded at build time.
  image: { remotePatterns: [{ protocol: 'https' }, { protocol: 'http' }] },
  integrations: [
    mdx(),
    sitemap({
      // Open Graph pictures and feeds are not pages.
      filter: (page) => !/\/blog\/(og\/|.*\.xml$)/.test(page),
    }),
    localEditor(),
    cloudflarePagesOutput(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
