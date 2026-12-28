# podtunes blog: Projektkonventionen

Blog für [podtunes](https://podtunes.app), einen accountlosen Musikplayer für Value4Value-Musik.
Eigenes Repo, eigenes Deployment (Cloudflare Pages), öffentlich unter **https://podtunes.app/blog**.
Ein Cloudflare Worker leitet nur `/blog*` hierher, alles andere geht an die App (Lovable).
Der vollständige Plan steht in `PLAN.md`; bei Details gilt der Plan.

## Harte Regeln

- **Nichts automatisch veröffentlichen:** weder Artikel noch Nostr-Events noch Social-Posts.
  Nur Christian setzt `status: 'published'`.
- **Repo `cleuenberg/podtunes` nur lesen**, nie ändern.
- **Keine Konten, DNS-Einträge, Domain-Einstellungen oder Worker-Routen selbst anlegen oder ändern.**
  Dafür Anleitungen in `docs/` schreiben, Christian führt sie aus.
- **Keine Secrets im Repo.** Neue Variablen nur mit Namen in `.env.example` eintragen.
  Der Nostr-Schlüssel kommt nie in CI. Dieses Repo ist öffentlich.
- **Keine Tracker, keine Cookies**, nichts, was ein Cookie-Banner nötig macht.
- Keine erfundenen Zitate, Meinungen oder Hörerlebnisse in Artikeln.

## Arbeitsweise

- Meilenstein für Meilenstein (`PLAN.md`, Abschnitt 5). Nach jedem anhalten, zusammenfassen,
  Prüfschritte nennen und auf Freigabe warten.
- Änderungen über Branch und Pull Request. Vor dem Push `pnpm verify` ausführen.
- Mit Christian Deutsch sprechen. Code, Kommentare, Commits und UI-Texte sind Englisch.

## Befehle

| Befehl               | Zweck                                                                                    |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm dev`           | Entwicklungsserver, http://localhost:4321/blog/                                          |
| `pnpm build`         | Statischer Build nach `dist/`, nur veröffentlichte Artikel                               |
| `pnpm preview`       | Gebauten Stand lokal ansehen                                                             |
| `pnpm verify`        | Format, ESLint, Artikel, Skript-Tests, `astro check`, Build, Build-Prüfung, Worker-Tests |
| `pnpm social <slug>` | Texte für Instagram und Nostr nach `social/` schreiben, postet nichts                    |
| `pnpm research`      | Themenvorschläge im Terminal ansehen                                                     |
| `pnpm format`        | Formatierung mit Prettier korrigieren                                                    |
| `pnpm test:e2e`      | Smoke-Tests mit Playwright gegen `dist/` (läuft in CI)                                   |
| `pnpm lighthouse`    | Lighthouse CI gegen `dist/` (läuft in CI)                                                |

## Technik

- Astro (statisch), TypeScript strict, Tailwind CSS 4, pnpm, Node 24 (`.nvmrc`).
- TypeScript bleibt auf 6.x, solange `@astrojs/check` und `typescript-eslint` 7 nicht unterstützen.
- **URLs:** `base: '/blog'`, `trailingSlash: 'always'`. Interne Links und Dateien aus `public/`
  immer über `withBase()` aus `src/lib/paths.ts`, nie hart mit `/` beginnen.
  Ausnahme: Links zurück zur App (`/`).
- **So wenig JavaScript wie möglich.** Inseln nur für den Player.
- **Sprache:** Inhalte auf Englisch unter `/blog/…`. Deutsch ist für später vorbereitet
  (`/blog/de/…`, `lang` im Frontmatter), deshalb keine Annahme „es gibt nur Englisch“ einbauen.
- **Design:** Tokens in `src/styles/global.css` stammen aus der App. Dunkel ist Standard,
  hell über `data-theme="light"` am `<html>`. Neue Seiten in beiden Themen prüfen. Farben immer über Tokens, nicht direkt.
  Wortmarke: „pod“ fett, „tunes“ normal.

- **Status:** `draft` und `review` erscheinen nur im Dev-Server, in Cloudflare-Previews und mit
  `SHOW_DRAFTS=true`. Jeder andere Build zeigt nur `published`. Die Logik steht in `src/lib/posts.ts`.
- **Slug = Dateiname** (`src/content/posts/<slug>.mdx`), kein eigenes Feld im Frontmatter.
- **Editor:** Keystatic, nur im Dev-Server (`src/editor/`), nie im Build. Felder in `keystatic.config.ts`
  und Schema in `src/content.config.ts` immer gemeinsam ändern.
- **MDX-Komponenten** ohne `import` verwenden (Keystatic kann keine Importe lesen). Neue Komponenten
  in `src/pages/[slug].astro` und in `keystatic.config.ts` eintragen.
- **Musik-Embeds** (`Track`, `Album`, `ArtistCard`) holen Daten zur Build-Zeit über
  `src/lib/podcast-index.ts` (Cache in `.cache/`). Fehlt ein Feed oder der API-Key, gibt es eine
  Warnung und eine einfache Karte, nie einen Build-Fehler. Cover werden beim Build heruntergeladen,
  Audio lädt erst beim Klick. App-Links über `src/lib/podtunes-links.ts` (mit UTM), nicht `/g/…`.
- **Build und Deployment:** Ausgabe nach `dist/blog/`, daneben `_headers` (noindex für pages.dev)
  und `_redirects` aus `src/build/cloudflare-pages.ts`. Der Worker in `worker/` wird nur über den
  manuellen Workflow „Deploy Worker“ ausgespielt, nie automatisch.
- **SEO:** Meta-Tags, Open Graph und JSON-LD in `src/components/Seo.astro`, Props über `BaseLayout`.
  Canonical-URLs zeigen immer auf `https://podtunes.app/blog/…`. OG-Bilder entstehen beim Build
  (`src/pages/og/[slug].png.ts`, Satori). Feeds enthalten nie Entwürfe. `robots.txt` gehört der App.
- **Redaktion:** Ablauf in `docs/editorial-workflow.md`, Regeln für Texte in
  `docs/editorial-guidelines.md`, Vorlagen in `docs/templates/`. Im Workflow „Article draft“ hat der Job
  mit Claude nur Leserechte. Schreibrechte bekommt nur der zweite Job ohne KI, das so lassen.
- **Artikelprüfung:** `scripts/check-articles.ts` (kein `TODO` in `published`, kein Code, kein HTML). Neue
  MDX-Komponenten auch dort eintragen.
- **Nostr:** `scripts/nostr-*.ts` laufen nur lokal und nur durch Christian, nie in CI. Signiert wird in seiner
  Signer-App (NIP-46). Kein nsec in Dateien, Variablen oder Eingaben. Anleitung: `docs/nostr.md`.
- **Rechtsseiten:** Impressum und Datenschutz liegen in der App (`/imprint`, `/privacy`, nur Englisch) und
  gelten auch für den Blog. Der Footer verlinkt dorthin. Verarbeitet der Blog neue Daten (Dienste,
  Speicher, Einbettungen), Christian darauf hinweisen, damit die Datenschutzerklärung angepasst wird.
- **Seiten:** Artikel liegen unter `/blog/<slug>/`. Neue feste Seiten auf oberster Ebene in
  `reservedSlugs` (`src/lib/reserved-slugs.ts`) eintragen. Artikel immer über `getPosts()` laden, nie direkt.

## Ordner

| Pfad                   | Inhalt                                                      |
| ---------------------- | ----------------------------------------------------------- |
| `src/pages/`           | Routen                                                      |
| `src/layouts/`         | Seitenlayouts                                               |
| `src/components/`      | Astro-Komponenten                                           |
| `src/content/posts/`   | Artikel (Markdown/MDX, Schema: `PLAN.md` Abschnitt 3)       |
| `src/content/authors/` | Autoren                                                     |
| `src/assets/posts/`    | Bilder der Artikel, je Slug ein Ordner                      |
| `src/editor/`          | Anbindung von Keystatic an den Dev-Server                   |
| `src/lib/`             | Hilfsfunktionen                                             |
| `src/i18n/ui.ts`       | Alle Oberflächentexte, nach Sprache getrennt                |
| `src/styles/`          | Globales CSS und Design-Tokens                              |
| `public/`              | Statische Dateien                                           |
| `docs/`                | Anleitungen für Christian                                   |
| `worker/`              | Cloudflare Worker mit Tests                                 |
| `e2e/`                 | Smoke-Tests (Playwright)                                    |
| `src/build/`           | Build-Integrationen (Cloudflare Pages)                      |
| `scripts/`             | Build-Prüfung, lokaler Server, Redaktions-Skripte mit Tests |
