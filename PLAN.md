# podtunes Blog – Umsetzungsplan für Claude Code

> **So verwendest du diese Datei:** Lege sie als `PLAN.md` in ein neues, leeres Repo `podtunes-blog` und starte Claude Code dort mit dem Kickoff-Prompt am Ende dieser Datei. Claude Code arbeitet Meilenstein für Meilenstein und hält nach jedem Meilenstein an.

---

## 1. Kontext

**podtunes** (https://podtunes.app) ist ein accountloser Musikplayer für Value4Value-Musik (Podcasting 2.0, Podcast Index). Lightning-Boosts laufen über Nostr Wallet Connect (NWC), Boosts werden zusätzlich als Nostr-Notes angezeigt und optional geteilt. Die App selbst wird in Lovable entwickelt (Repo `cleuenberg/podtunes`) und soll **nicht** angefasst werden.

Der Blog entsteht als **eigenständiges Projekt** mit eigenem Repo und eigenem Deployment (Cloudflare Pages), ist für Besucher aber unter **https://podtunes.app/blog** erreichbar. Dafür steht Cloudflare als Reverse Proxy vor podtunes.app: Ein Worker leitet nur `/blog*` an das Pages-Projekt weiter, alle anderen Pfade gehen unverändert an Lovable.

```
Besucher → podtunes.app (Cloudflare, proxied)
             ├─ /blog*  → Worker → podtunes-blog.pages.dev (Astro, dieses Repo)
             └─ alles andere → Lovable (podtunes-App, unverändert)
```

**Inhalte:**
- Artists & Alben: Spotlights, Album-Besprechungen, Wochenüberblick „Neu im Index“
- V4V-Szene: Trends, Datenanalysen, monatliche „Boostboard“-Charts
- Guides für Hörer (Boosts, Wallet verbinden) und für Künstler (V4V-Feed veröffentlichen, Umzug von Wavlake)
- Inside podtunes: Hintergründe, Changelog, Roadmap

**Ziele:** Artikel, die Leser wirklich interessieren und neue Nutzer in die App bringen (SEO, Teilen durch Künstler, Nostr-Reichweite).

**Wichtigste Randbedingung:** KI-recherchierte Entwürfe gehen **nie automatisch online**. Jeder Artikel wird von Christian manuell überarbeitet und freigegeben.

---

## 2. Technische Entscheidungen

| Bereich | Entscheidung |
|---|---|
| Framework | **Astro** (aktuelle stabile Version), statische Ausgabe, TypeScript strict |
| Inhalte | Markdown/MDX in `src/content/` über Astro Content Collections mit Zod-Schema |
| Editor-Oberfläche | **Keystatic** (lokaler Modus, später optional GitHub-Modus) |
| Styling | Tailwind CSS, Design-Tokens aus podtunes übernehmen (Blau–Orange-Verlauf, Wortmarke: „pod“ fett, „tunes“ normal, Signet: Play-Symbol mit Funkwellen) |
| Hosting | **Cloudflare Pages** (Projekt `podtunes-blog`), Preview-Deployment pro Pull Request, Produktion = `main` |
| Öffentliche URL | **`https://podtunes.app/blog`** über einen Cloudflare Worker (Route `podtunes.app/blog*`). Astro: `site: 'https://podtunes.app'`, `base: '/blog'`, `trailingSlash: 'always'` |
| Worker | Eigener Ordner `worker/` in diesem Repo, Deployment mit Wrangler, eigene GitHub Action |
| Sprache | **Offene Entscheidung, bitte zu Beginn fragen.** Bis dahin: Englisch als Standard, Struktur i18n-fähig anlegen (Astro i18n-Routing, `lang` im Frontmatter), damit Deutsch später ergänzt werden kann |
| Paketmanager | pnpm |
| Qualität | ESLint, Prettier, `astro check`, Playwright-Smoke-Test, Lighthouse-Check in CI |

**Grundsätze:**
- Keine Tracker und keine Cookies. Falls Statistik gewünscht ist: Cloudflare Web Analytics (cookielos).
- So wenig JavaScript wie möglich, Inseln nur für den Player.
- Geheimnisse (Podcast-Index-Key, Nostr-Schlüssel) **nie** ins Repo. `.env.example` pflegen.
- Der Nostr-Signaturschlüssel wird **nicht** in CI hinterlegt (siehe M5).

---

## 3. Content-Modell

Collection `posts`, Frontmatter-Schema (Zod):

```ts
{
  title: string,
  description: string,            // Meta-Description, max. 160 Zeichen
  slug: string,
  category: 'artists' | 'albums' | 'scene' | 'guides' | 'inside',
  tags: string[],
  lang: 'en' | 'de',
  status: 'draft' | 'review' | 'published',
  publishedAt?: Date,
  updatedAt?: Date,
  author: string,                 // Standard: "Christian Leuenberg"
  aiAssisted: boolean,            // für den Transparenzhinweis
  cover?: { src: string, alt: string, credit?: string },
  artists?: { name: string, feedGuid?: string, publisherGuid?: string, npub?: string }[],
  sources?: { title: string, url: string }[],
  disclosure?: string,            // z. B. Mitwirkung an der besprochenen Produktion
  nostrEventId?: string           // wird nach dem Crossposting gesetzt
}
```

- In Produktions-Builds werden nur Artikel mit `status: 'published'` gerendert. Preview-Builds zeigen alles, mit einem deutlichen „Entwurf“-Banner.
- Collection `authors` (einfach gehalten).

---

## 4. Komponenten

- **`<Track feedGuid itemGuid? />`** und **`<Album feedGuid />`**: holen zur **Build-Zeit** Metadaten (Titel, Cover, Artist, Value-Block vorhanden ja/nein) aus der Podcast Index API und zeigen eine Karte mit Cover, Titel, Play-Button (Audio lädt erst beim Klick) sowie den Buttons **„In podtunes öffnen“** und **„Boosten“** (Deep Link in die App).
  - **Aufgabe:** Die URL-Muster für Artist-, Album- und Track-Seiten in podtunes ermitteln (Routen im Repo `cleuenberg/podtunes` nur **lesen**, oder Christian fragen). Deep Links bekommen UTM-Parameter (`utm_source=blog&utm_medium=article&utm_campaign=<slug>`).
  - API-Antworten in `.cache/` zwischenspeichern, damit Builds nicht an Rate-Limits scheitern.
  - Fallback, wenn ein Feed nicht gefunden wird: Build-Warnung, statische Karte ohne Player.
- **`<ArtistCard />`**: Name, Bild, Links (Website, Nostr-Profil, podtunes-Künstlerseite).
- **`<Callout type="disclosure|tip|note" />`**
- **`<AppCta />`**: dezenter Hinweis auf podtunes am Artikelende (Web-App, Zapstore, Alby-Hub-App-Store).
- **`<AiNotice />`**: kurzer Transparenzhinweis bei `aiAssisted: true` („Recherche mit KI-Unterstützung, redaktionell überarbeitet von …“).

---

## 5. Meilensteine

Nach **jedem** Meilenstein anhalten, zusammenfassen, was erledigt ist, und auf Freigabe warten.

### M0 – Fundament
- Astro-Projekt, TypeScript strict, Tailwind, ESLint, Prettier, pnpm
- Ordnerstruktur, `README.md`, `CLAUDE.md` mit Projektkonventionen (Kurzfassung dieses Plans)
- GitHub Actions: Lint, `astro check`, Build bei jedem PR
- **Fertig, wenn:** `pnpm build` grün läuft und CI auf einem Test-PR grün ist

### M1 – Layout & Grundseiten
- `base: '/blog'` von Anfang an setzen. Alle internen Links und Assets über `import.meta.env.BASE_URL` bzw. Astro-Helfer bauen, nie hart kodiert mit `/`
- Basis-Layout im podtunes-Look (Header mit Wortmarke und Link zurück zur App unter `/`, Footer mit Impressum- und Datenschutz-Link, die Inhalte liefert Christian), Dark/Light passend zur App
- Startseite (neueste Artikel, Hervorhebung), Artikelseite, Kategorieseiten, Tag-Seiten, Archiv, 404
- Typografie für lange Texte (gute Lesbarkeit, max. ~70 Zeichen Zeilenlänge)
- **Fertig, wenn:** zwei Dummy-Artikel in allen Ansichten korrekt erscheinen, Lighthouse ≥ 95 in allen Kategorien

### M2 – Content-Modell & Editor
- Content Collections mit dem Schema aus Abschnitt 3
- Draft/Review/Published-Logik inkl. Entwurfsbanner in Previews
- Keystatic einrichten (lokaler Modus), alle Felder bearbeitbar, MDX-Komponenten im Editor einfügbar
- **Fertig, wenn:** Christian lokal einen Artikel in Keystatic anlegen, Status ändern und als Vorschau ansehen kann

### M3 – Musik-Embeds
- Podcast-Index-Client (Auth-Header nach API-Doku, Key/Secret aus `.env`), Cache, Fehlerbehandlung
- `<Track>`, `<Album>`, `<ArtistCard>` mit Deep Links in die App
- **Fertig, wenn:** ein Beispielartikel mit drei echten Music-Feeds korrekt rendert und abspielt, und ein ungültiger Feed nur eine Warnung erzeugt

### M4 – SEO, Feeds & Deployment
- Meta-Tags, Open Graph und Twitter Cards, automatisch generierte OG-Bilder pro Artikel (Titel + Cover im podtunes-Stil, z. B. mit Satori)
- JSON-LD (`Article`, `MusicAlbum`/`MusicGroup` wo passend), Sitemap, `robots.txt`, kanonische URLs
- RSS-Feed (gesamt und pro Kategorie)
- Cloudflare Pages: Produktion aus `main`, Preview pro PR. Der Build legt alles unter `dist/blog/…` ab, damit Pfade auf pages.dev und hinter dem Worker identisch sind
- **pages.dev nicht indexieren:** `_headers` mit `X-Robots-Tag: noindex` nur für die `*.pages.dev`-Hosts; Canonical-URLs zeigen immer auf `https://podtunes.app/blog/…`
- **Worker** (`worker/`):
  - Route `podtunes.app/blog*`, leitet an `podtunes-blog.pages.dev` weiter (Pfad und Query unverändert, Methode und Header durchreichen)
  - `/blog` → 301 auf `/blog/`
  - Nur GET/HEAD durchlassen, Fehler des Upstreams als 502 mit schlichter Fehlerseite
  - Caching-Header von Pages übernehmen, keine eigene Cache-Logik
  - Test mit Wrangler/Miniflare (Weiterleitung, Redirect, Query-Erhalt)
- **Anleitung `docs/setup-cloudflare.md`** für Christian, der die Konto-, DNS- und Lovable-Schritte selbst ausführt:
  1. DNS-Zone podtunes.app bei Cloudflare (falls noch nicht)
  2. Domain in Lovable neu verbinden mit **Advanced → „Uses Cloudflare or similar proxy“** (Lovable nutzt dann einen CNAME statt A-Eintrag)
  3. CNAME für `@` (und ggf. `www`) in Cloudflare auf „Proxied“ (orange Wolke), SSL „Full (strict)“; Rocket Loader aus
  4. Prüfen, dass die App unter podtunes.app normal läuft (inkl. Boosts/NWC), **bevor** der Worker aktiviert wird
  5. Pages-Projekt anlegen, Umgebungsvariablen setzen, Worker-Route aktivieren
  6. Rückbau-Anleitung: Worker-Route entfernen genügt, um den Blog abzuschalten; Proxy-Modus zurück auf DNS-only, falls nötig
- **Lovable-Prompt** für die App-Seite (Abschnitt 8) bereitstellen; Christian schickt ihn selbst an Lovable
- Hinweis in der README: Google Search Console für podtunes.app einrichten (Domain-Property), Blog-Sitemap dort einreichen
- **Fertig, wenn:** der Blog unter https://podtunes.app/blog/ live ist, die App unter allen anderen Pfaden unverändert funktioniert (auch nach einem App-Besuch mit installiertem Service Worker), Feed und Sitemap validieren, pages.dev `noindex` liefert und ein PR eine Preview-URL bekommt

### M5 – Redaktions-Pipeline (KI-Entwürfe mit menschlicher Freigabe)

**a) Themenvorschläge (automatisch, wöchentlich)**
- Skript `scripts/research.ts`, das über die Podcast Index API neue und kürzlich aktualisierte Music-Feeds (medium = music) sowie Feeds mit Value-Block sammelt, optional ergänzt um Nostr-Boost-Notes von gängigen Relays
- GitHub Action (Cron, montags) führt das Skript aus und legt **ein GitHub-Issue „Themenvorschläge KW xx“** an: 5–8 Vorschläge mit Kategorie, einem Satz Begründung und den Quell-Feeds
- Keine Artikel in diesem Schritt

**b) Entwurf auf Anforderung**
- Christian wählt ein Thema, indem er ein Issue mit Label `entwurf` anlegt oder labelt
- Eine GitHub Action mit der offiziellen Claude-Code-Action (`anthropics/claude-code-action`) schreibt daraufhin den Entwurf als **Pull Request** mit `status: 'draft'` und `aiAssisted: true`
- Für den Entwurf gilt die Datei `docs/editorial-guidelines.md`, die du in diesem Meilenstein anlegst:
  - Fakten nur aus Feed-Daten und verlinkten Quellen, alle Quellen in `sources`
  - **Keine erfundenen Zitate, Meinungen oder Hörerlebnisse.** Wertende Stellen als `<!-- TODO: eigene Einschätzung -->` markieren
  - Offene Punkte als `TODO` markieren, Embeds mit echten GUIDs einsetzen
  - Ton: kundig, zugänglich, nicht werblich. Struktur je Kategorie als Vorlage in `docs/templates/`
- Der PR bekommt automatisch eine Cloudflare-Preview

**c) Überarbeitung & Freigabe (manuell)**
- Christian überarbeitet im PR (lokal, in Keystatic oder direkt auf GitHub), setzt `status: 'published'` und merged
- **Schutz:** CI schlägt fehl, wenn ein Artikel mit `status: 'published'` noch `TODO`-Markierungen enthält. Branch-Protection auf `main` (Merge nur durch Christian)

**d) Nach der Veröffentlichung**
- Lokales Skript `pnpm nostr:publish <slug>`: veröffentlicht den Artikel als Nostr-Long-Form-Event (NIP-23, kind 30023) mit Canonical-Link zum Blog, `p`-Tags für die erwähnten Künstler-npubs, und trägt die Event-ID ins Frontmatter ein. Der Schlüssel kommt aus einer lokalen `.env` oder einem NIP-46-Signer und **nie** aus CI
- Optional: `pnpm social <slug>` erzeugt einen Text für Instagram und Nostr-Kurznotiz (nur als Datei ausgeben, nicht automatisch posten)

**Fertig, wenn:** Ein Testdurchlauf funktioniert: Issue mit Vorschlägen → Label `entwurf` → Entwurfs-PR mit Preview → manuelle Freigabe → Merge → live → Nostr-Event per lokalem Skript.

### M6 (später, nicht jetzt umsetzen)
- Newsletter (z. B. Buttondown oder ein eigener RSS-zu-Mail-Weg)
- Monatliches „Boostboard“ als datengetriebene Seite
- Deutsche Sprachversion, falls gewünscht
- Zap-Splits an besprochene Künstler bei Nostr-Zaps auf Artikel

---

## 6. Was Claude Code NICHT tun soll
- Keine Änderungen am Repo `cleuenberg/podtunes` (nur lesen, um Routen zu verstehen)
- Nichts automatisch veröffentlichen: weder Artikel noch Nostr-Events noch Social-Posts
- Keine Konten anlegen, keine DNS-Einträge, Domain-Einstellungen oder Worker-Routen selbst ändern, keine Secrets ins Repo schreiben (Anleitungen schreiben, Christian führt aus)
- Keine Tracker, keine Cookie-Banner-Pflicht erzeugen

---

## 7. Kickoff-Prompt für Claude Code

```
Lies PLAN.md vollständig. Du baust den Blog für podtunes, erreichbar unter
https://podtunes.app/blog (eigenes Deployment auf Cloudflare Pages, eingebunden per Worker).

Bevor du Code schreibst:
1. Stell mir die offenen Fragen aus dem Plan (vor allem die Sprache des Blogs)
   und alles, was du für M0 bis M2 sonst noch wissen musst. Höchstens 5 Fragen.
2. Schlag mir eine kurze Aufgabenliste für M0 vor.

Arbeite dann Meilenstein für Meilenstein. Halte nach jedem Meilenstein an,
fasse zusammen, was erledigt ist und wie ich es prüfen kann, und warte auf meine Freigabe.
Halte dich an Abschnitt 6 („Was Claude Code NICHT tun soll“).
Lege in M0 eine CLAUDE.md mit den dauerhaften Projektkonventionen an.
```

---

## 8. Lovable-Prompt für die podtunes-App

Diesen Prompt schickt Christian selbst an Lovable, **bevor** die Worker-Route aktiviert wird:

```
Der Pfad /blog unter podtunes.app wird künftig von einem separaten Blog bedient,
den ein Cloudflare Worker vor der App ausliefert. Die App darf diesen Pfad nicht abfangen.

Bitte:
1. Prüfe, ob die App einen Service Worker / PWA-Setup hat (z. B. vite-plugin-pwa / Workbox).
   Falls ja: /blog und alles darunter vom Navigations-Fallback ausschließen
   (navigateFallbackDenylist: [/^\/blog(\/|$)/]) und sicherstellen, dass /blog-Anfragen
   nicht aus dem Precache bedient werden. Der aktualisierte Service Worker soll sich
   beim nächsten Besuch zuverlässig aktivieren.
2. Stelle sicher, dass der Router keine Route /blog oder /blog/* hat und dass der
   Catch-all/404 der App /blog nicht behandelt.
3. Ergänze in public/robots.txt die Zeile:
   Sitemap: https://podtunes.app/blog/sitemap-index.xml
4. Füge in der App-Navigation (Menü bzw. Footer) einen Link „Blog“ auf /blog/ ein,
   als normalen <a href>-Link (kein Client-Routing), damit der Browser die Seite neu lädt.

Ändere sonst nichts an Routing, Domain oder Hosting.
```
