# podtunes blog

The blog of [podtunes](https://podtunes.app), an accountless player for Value4Value music.
Built with Astro as a static site, to be served at <https://podtunes.app/blog>.

## Getting started

Requires Node 24 (see `.nvmrc`) and [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev
```

Then open <http://localhost:4321/blog/>. The site lives below `/blog`, so `/` returns a 404.

The local editor (Keystatic) is at <http://127.0.0.1:4321/keystatic>, see [docs/editor.md](docs/editor.md) (German).

`pnpm build` only contains published articles. Use `SHOW_DRAFTS=true pnpm build` to include drafts.

Music embeds need a [Podcast Index](https://api.podcastindex.org) API key: copy `.env.example` to `.env` and fill in `PODCAST_INDEX_KEY` and `PODCAST_INDEX_SECRET`. Without them the build still works and shows simple cards instead.

## Checks

`pnpm verify` runs the quick checks: Prettier, ESLint, `astro check`, the build, a check of the built
files (`pnpm check:build`: canonical URLs, broken links, sitemap, feeds, JSON-LD) and the Worker tests.

CI also runs these, after a build:

| Command           | What it does                                                          |
| ----------------- | --------------------------------------------------------------------- |
| `pnpm lighthouse` | Lighthouse CI on the production build, fails below the set scores     |
| `pnpm test:e2e`   | Playwright smoke tests (run `pnpm exec playwright install chromium`)  |
| `pnpm serve:dist` | Serves `dist/` like Cloudflare Pages at <http://localhost:4400/blog/> |

## Deployment

The build writes the site to `dist/blog/`, plus `_headers` and `_redirects` for Cloudflare Pages in
`dist/`. Pages builds `main` for production and every other branch as a preview, with drafts and
`noindex`. A Cloudflare Worker (`worker/`) serves it at `podtunes.app/blog`. Setup steps:
[docs/setup-cloudflare.md](docs/setup-cloudflare.md) (German). The Worker is deployed by hand
with the "Deploy Worker" workflow.

### Search engines

After the launch, set up [Google Search Console](https://search.google.com/search-console) for
podtunes.app as a **domain property** (verified with a DNS TXT record in Cloudflare), so it covers
the app and the blog. Then submit `https://podtunes.app/blog/sitemap-index.xml` under
**Sitemaps**. The app's `robots.txt` also points to it (see
[docs/lovable-prompt.md](docs/lovable-prompt.md)).

## Project docs

- [PLAN.md](PLAN.md): full implementation plan and milestones (German)
- [CLAUDE.md](CLAUDE.md): project conventions (German)
