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

`pnpm verify` runs everything CI runs on each pull request: Prettier, ESLint, `astro check` and the build.

## Project docs

- [PLAN.md](PLAN.md): full implementation plan and milestones (German)
- [CLAUDE.md](CLAUDE.md): project conventions (German)
