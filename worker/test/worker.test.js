// Tests the Worker's fetch handler with Node's built-in Request/Response
// and a fake Pages upstream in place of the global fetch.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import worker from '../src/index.js';

/** @type {Request[]} */
let seen = [];
/** @type {(request: Request) => Response | Promise<Response>} */
let upstream;
const realFetch = globalThis.fetch;
const env = { UPSTREAM_HOST: 'podtunes-blog.pages.dev' };

const get = (path, init = {}) =>
  worker.fetch(new Request(`https://podtunes.app${path}`, init), env);

describe('blog proxy worker', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });
  beforeEach(() => {
    seen = [];
    globalThis.fetch = async (input, init) => {
      const request = new Request(input, init);
      seen.push(request);
      return upstream(request);
    };
    upstream = () =>
      new Response('<h1>blog</h1>', {
        headers: {
          'Content-Type': 'text/html',
          'Cache-Control': 'public, max-age=0, must-revalidate',
          ETag: '"abc"',
          'X-Robots-Tag': 'noindex',
        },
      });
  });

  it('redirects /blog to /blog/ with 301 and keeps the query', async () => {
    const response = await get('/blog?utm_source=x');
    assert.equal(response.status, 301);
    assert.equal(
      response.headers.get('Location'),
      'https://podtunes.app/blog/?utm_source=x',
    );
    assert.equal(seen.length, 0);
  });

  it('forwards path and query unchanged to Pages', async () => {
    const response = await get('/blog/some-article/?a=1&b=%C3%BC');
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '<h1>blog</h1>');
    assert.equal(seen.length, 1);
    assert.equal(
      seen[0].url,
      'https://podtunes-blog.pages.dev/blog/some-article/?a=1&b=%C3%BC',
    );
    assert.equal(seen[0].method, 'GET');
  });

  it('passes caching headers through and removes the pages.dev noindex', async () => {
    const response = await get('/blog/');
    assert.equal(
      response.headers.get('Cache-Control'),
      'public, max-age=0, must-revalidate',
    );
    assert.equal(response.headers.get('ETag'), '"abc"');
    assert.equal(response.headers.get('X-Robots-Tag'), null);
  });

  it('passes request headers through, but not cookies or Cloudflare headers', async () => {
    await get('/blog/', {
      headers: {
        Accept: 'text/html',
        'If-None-Match': '"abc"',
        Cookie: 'session=secret',
        'CF-Connecting-IP': '203.0.113.1',
      },
    });
    const headers = seen[0].headers;
    assert.equal(headers.get('Accept'), 'text/html');
    assert.equal(headers.get('If-None-Match'), '"abc"');
    assert.equal(headers.get('Cookie'), null);
    assert.equal(headers.get('CF-Connecting-IP'), null);
  });

  it('passes upstream 304 and 404 responses through', async () => {
    upstream = (request) =>
      new Response(null, {
        status: request.url.endsWith('/missing/') ? 404 : 304,
      });
    assert.equal((await get('/blog/missing/')).status, 404);
    assert.equal((await get('/blog/')).status, 304);
  });

  it('allows HEAD', async () => {
    const response = await get('/blog/', { method: 'HEAD' });
    assert.equal(response.status, 200);
    assert.equal(seen[0].method, 'HEAD');
  });

  it('rejects other methods with 405 without asking Pages', async () => {
    const response = await get('/blog/', { method: 'POST', body: 'x' });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('Allow'), 'GET, HEAD');
    assert.equal(seen.length, 0);
  });

  it('turns upstream server errors into a plain 502 page', async () => {
    upstream = () => new Response('boom', { status: 503 });
    const response = await get('/blog/');
    assert.equal(response.status, 502);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.match(await response.text(), /temporarily unavailable/);
  });

  it('turns a failed upstream connection into a 502 page', async () => {
    upstream = () => {
      throw new Error('connection refused');
    };
    assert.equal((await get('/blog/')).status, 502);
  });

  it('keeps redirects from Pages on podtunes.app', async () => {
    upstream = (request) =>
      request.url.includes('/absolute')
        ? new Response(null, {
            status: 308,
            headers: {
              Location: 'https://podtunes-blog.pages.dev/blog/absolute/?x=1',
            },
          })
        : new Response(null, {
            status: 308,
            headers: { Location: '/blog/relative/' },
          });
    assert.equal(
      (await get('/blog/absolute')).headers.get('Location'),
      '/blog/absolute/?x=1',
    );
    assert.equal(
      (await get('/blog/relative')).headers.get('Location'),
      '/blog/relative/',
    );
  });

  it('leaves other paths that match the route pattern to the app', async () => {
    upstream = (request) => new Response(`origin ${new URL(request.url).host}`);
    const response = await get('/blogroll');
    assert.equal(await response.text(), 'origin podtunes.app');
  });
});
