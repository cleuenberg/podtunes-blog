import keystatic from '@keystatic/astro';
import react from '@astrojs/react';
import type { AstroIntegration } from 'astro';
import type { Connect, Plugin } from 'vite';
import { ORIGINAL_URL_HEADER } from './header';

/**
 * Local Keystatic editor. It only exists in `astro dev`: production builds stay
 * fully static and contain neither the editor nor React.
 *
 * Keystatic hard-codes `/keystatic` and `/api/keystatic` and cannot run below a
 * base path, while Astro only serves routes below `base`. The middleware maps
 * Keystatic's addresses to the real routes; the address bar stays unchanged.
 */
export function localEditor(): AstroIntegration {
  return {
    name: 'podtunes:local-editor',
    hooks: {
      'astro:config:setup': ({
        command,
        config,
        injectRoute,
        updateConfig,
      }) => {
        if (command !== 'dev') return;
        injectRoute({
          entrypoint: new URL('./api.ts', import.meta.url),
          pattern: '/keystatic-api',
          prerender: false,
        });
        updateConfig({
          integrations: [react(), keystatic()],
          vite: { plugins: [rewritePlugin(config.base)] },
        });
      },
    },
  };
}

function rewritePlugin(base: string): Plugin {
  const prefix = base.replace(/\/+$/, '');
  const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
    const url = req.url ?? '';
    // Never trust a header sent by the client.
    delete req.headers[ORIGINAL_URL_HEADER];
    if (/^\/api\/keystatic(\/|\?|$)/.test(url)) {
      req.headers[ORIGINAL_URL_HEADER] = url;
      req.url = `${prefix}/keystatic-api/`;
    } else if (/^\/keystatic(\/|\?|$)/.test(url)) {
      // Keystatic reads the path in the browser, so one page serves them all.
      req.url = `${prefix}/keystatic/`;
    }
    next();
  };
  return {
    name: 'podtunes:keystatic-rewrite',
    enforce: 'post',
    configureServer(server) {
      // After Astro has installed its own middlewares, so this one runs first.
      return () => {
        server.middlewares.stack.unshift({ route: '', handle: rewrite });
      };
    },
  };
}
