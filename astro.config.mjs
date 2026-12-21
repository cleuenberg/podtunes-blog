// @ts-check
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { localEditor } from './src/editor/integration.ts';

export default defineConfig({
  site: 'https://podtunes.app',
  // The blog is served below the app's domain by a Cloudflare Worker.
  base: '/blog',
  trailingSlash: 'always',
  output: 'static',
  i18n: {
    // English lives at /blog/…, German can be added later at /blog/de/….
    locales: ['en', 'de'],
    defaultLocale: 'en',
    routing: { prefixDefaultLocale: false },
  },
  // Music covers come from any host and are downloaded at build time.
  image: { remotePatterns: [{ protocol: 'https' }, { protocol: 'http' }] },
  integrations: [mdx(), localEditor()],
  vite: {
    plugins: [tailwindcss()],
  },
});
