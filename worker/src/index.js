// @ts-check
/**
 * Serves the blog under podtunes.app/blog by forwarding to Cloudflare Pages.
 * Route: podtunes.app/blog* — every other path never reaches this Worker and
 * goes to the podtunes app (Lovable) unchanged.
 *
 * @typedef {{ UPSTREAM_HOST: string }} Env
 */

const ALLOWED_METHODS = 'GET, HEAD';

// Headers that belong to this hop or to podtunes.app and must not reach Pages.
// Cookies of the app are dropped: the blog uses none, and they are private.
const DROP_REQUEST_HEADERS =
  /^(host|cookie|cf-.*|x-forwarded-.*|x-real-ip|true-client-ip)$/i;

const ERROR_PAGE = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Blog temporarily unavailable – podtunes</title>
<style>body{font:16px/1.5 system-ui,sans-serif;background:#020618;color:#f8fafc;display:grid;place-items:center;min-height:100vh;margin:0;padding:1rem}a{color:#09b5fc}</style>
<main><h1>The blog is temporarily unavailable</h1><p>Please try again in a moment, or <a href="/">open the podtunes app</a>.</p></main>
</html>`;

/** @returns {Response} */
function badGateway() {
  return new Response(ERROR_PAGE, {
    status: 502,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default {
  /**
   * @param {Request} request
   * @param {Env} env
   * @returns {Promise<Response>}
   */
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/blog') {
      url.pathname = '/blog/';
      return Response.redirect(url.toString(), 301);
    }
    // The route pattern blog* also matches /blogroll and the like: those
    // belong to the app, so send them on to the origin untouched.
    if (!url.pathname.startsWith('/blog/')) return fetch(request);

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: { Allow: ALLOWED_METHODS },
      });
    }

    const upstream = new URL(
      url.pathname + url.search,
      `https://${env.UPSTREAM_HOST}`,
    );
    const headers = new Headers();
    for (const [name, value] of request.headers) {
      if (!DROP_REQUEST_HEADERS.test(name)) headers.set(name, value);
    }

    /** @type {Response} */
    let response;
    try {
      response = await fetch(upstream, {
        method: request.method,
        headers,
        redirect: 'manual',
      });
    } catch {
      return badGateway();
    }
    if (response.status >= 500) return badGateway();

    // Caching headers from Pages are passed on as they are; no own cache logic.
    const outHeaders = new Headers(response.headers);
    // Pages marks pages.dev as noindex; on podtunes.app the blog must be indexable.
    outHeaders.delete('X-Robots-Tag');
    // Redirects from Pages must stay on podtunes.app.
    const location = outHeaders.get('Location');
    if (location) {
      const target = new URL(location, upstream);
      if (target.host === env.UPSTREAM_HOST) {
        outHeaders.set(
          'Location',
          target.pathname + target.search + target.hash,
        );
      }
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: outHeaders,
    });
  },
};
