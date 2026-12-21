# Blog unter podtunes.app/blog einrichten

Diese Schritte führst du selbst aus. Claude legt keine Konten, DNS-Einträge oder Routen an.
Reihenfolge einhalten: Die App muss hinter dem Cloudflare-Proxy laufen, **bevor** der Worker
aktiv wird.

```
Besucher → podtunes.app (Cloudflare, Proxy)
             ├─ /blog*  → Worker podtunes-blog-proxy → podtunes-blog.pages.dev
             └─ alles andere → Lovable (unverändert)
```

**Stand am 21.12.2026:** Die Nameserver von podtunes.app zeigen schon auf Cloudflare
(`connie`/`guss.ns.cloudflare.com`). Der A-Eintrag zeigt auf Lovable (`185.158.133.1`).

## 1. DNS-Zone bei Cloudflare

Erledigt, siehe oben. Prüfen: Im Cloudflare-Dashboard ist podtunes.app als Zone **Active**.

## 2. Domain in Lovable neu verbinden

1. Lovable → Projekt podtunes → **Settings → Domains**.
2. podtunes.app neu verbinden und dabei **Advanced → „Uses Cloudflare or similar proxy“**
   wählen. Lovable nennt dann ein CNAME-Ziel statt einer IP.
3. Das CNAME-Ziel notieren und Lovables Verifizierungs-Eintrag (TXT) in Cloudflare anlegen,
   falls Lovable einen verlangt.

## 3. DNS-Einträge in Cloudflare

Cloudflare → podtunes.app → **DNS → Records**:

1. Den bisherigen A-Eintrag für `@` (185.158.133.1) durch einen **CNAME** für `@` auf das
   Lovable-Ziel ersetzen, **Proxy status: Proxied** (orange Wolke). Cloudflare erlaubt einen
   CNAME auf der Zone (CNAME-Flattening).
2. Für `www` genauso, falls es `www.podtunes.app` gibt.
3. **SSL/TLS → Overview:** Modus **Full (strict)**.
4. **Speed → Optimization:** **Rocket Loader aus.** Er schreibt Skripte um und kann die App und
   den Player stören.

## 4. App prüfen, bevor der Worker kommt

Ein paar Minuten warten, dann in einem privaten Fenster:

- [ ] `https://podtunes.app/` lädt, Antwort-Header `server: cloudflare`.
- [ ] Suche, Album öffnen, Track abspielen.
- [ ] Wallet per NWC verbinden und einen kleinen Boost senden, Boost-Note erscheint.
- [ ] Ein Deep Link wie `https://podtunes.app/g/<feedGuid>` leitet weiter.
- [ ] `https://podtunes.app/blog/` zeigt noch die 404-Seite der App.

Klappt etwas nicht: Proxy-Status auf **DNS only** (graue Wolke) zurückstellen, siehe Rückbau.

## 5. Pages-Projekt anlegen

1. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git**.
2. Repo `cleuenberg/podtunes-blog` wählen. Projektname **`podtunes-blog`**, damit die
   Adresse `podtunes-blog.pages.dev` lautet (der Worker erwartet genau diese, siehe
   `worker/wrangler.toml`).
3. Build-Einstellungen:

   | Feld                   | Wert         |
   | ---------------------- | ------------ |
   | Production branch      | `main`       |
   | Framework preset       | None         |
   | Build command          | `pnpm build` |
   | Build output directory | `dist`       |
   | Root directory         | leer lassen  |

   `dist` ist richtig, nicht `dist/blog`: Der Build legt die Seite selbst unter `dist/blog/` ab
   und daneben `_headers` und `_redirects` für Pages.

4. **Environment variables**, jeweils für **Production und Preview**:

   | Name                   | Wert                   | Art    |
   | ---------------------- | ---------------------- | ------ |
   | `NODE_VERSION`         | `24`                   | Text   |
   | `PNPM_VERSION`         | `12.30.1`              | Text   |
   | `PODCAST_INDEX_KEY`    | dein Key aus `.env`    | Secret |
   | `PODCAST_INDEX_SECRET` | dein Secret aus `.env` | Secret |

   Ohne die beiden Podcast-Index-Werte baut die Seite trotzdem, zeigt aber nur einfache
   Musik-Karten.

5. **Save and Deploy.** Der erste Build dauert ein paar Minuten.
6. Prüfen:
   - [ ] `https://podtunes-blog.pages.dev/blog/` zeigt den Blog.
   - [ ] `curl -sI https://podtunes-blog.pages.dev/blog/ | grep -i x-robots` zeigt
         `x-robots-tag: noindex`.
   - [ ] **Settings → Builds → Preview deployments:** „All non-production branches“ ist an.
         Ein Pull Request bekommt dann einen Kommentar mit Preview-URL. Previews zeigen auch
         Entwürfe.

Falls der Build an pnpm scheitert (alte Version erkannt): Build command auf
`npx -y pnpm@12.30.1 install --frozen-lockfile && npx -y pnpm@12.30.1 build` setzen und die
Variable `SKIP_DEPENDENCY_INSTALL` mit Wert `1` ergänzen.

## 6. Lovable-Prompt und Worker

1. Den Prompt aus [lovable-prompt.md](lovable-prompt.md) an Lovable schicken und dessen
   Änderungen veröffentlichen.
2. **API-Token anlegen:** Cloudflare → **My Profile → API Tokens → Create Token** → Vorlage
   **„Edit Cloudflare Workers“**. Unter _Account Resources_ nur dein Konto, unter
   _Zone Resources_ nur **podtunes.app**. Token kopieren.
3. **Account ID** steht in der rechten Spalte der Zonen-Übersicht von podtunes.app.
4. GitHub → `cleuenberg/podtunes-blog` → **Settings → Secrets and variables → Actions**:
   `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` anlegen. Unter **Environments** ein
   Environment `production` anlegen. Dort kannst du eine Freigabe durch dich verlangen.
5. **Actions → Deploy Worker → Run workflow.** Der Workflow testet den Worker und spielt ihn
   mit der Route `podtunes.app/blog*` aus.

   Alternativ lokal: `cd worker && npx wrangler login && npx wrangler deploy`.

## 7. Prüfen, dass alles läuft

- [ ] `https://podtunes.app/blog` leitet mit 301 auf `/blog/`.
- [ ] `https://podtunes.app/blog/` zeigt den Blog, ohne `x-robots-tag`:
      `curl -sI https://podtunes.app/blog/ | grep -i robots` gibt nichts aus.
- [ ] `https://podtunes.app/blog/rss.xml` und `https://podtunes.app/blog/sitemap-index.xml`
      laden. Feed prüfen mit https://validator.w3.org/feed/.
- [ ] App unter `/`, `/g/<feedGuid>` und einer Künstlerseite funktioniert unverändert.
- [ ] Ein Artikel teilen, etwa in einem Nostr-Client oder mit https://www.opengraph.xyz:
      Vorschaubild erscheint.
- [ ] Danach die Google Search Console einrichten, siehe README.

## Rückbau

- **Blog abschalten:** Cloudflare → Workers & Pages → `podtunes-blog-proxy` →
  **Settings → Domains & Routes** → Route `podtunes.app/blog*` entfernen. Sofort wirksam, die App
  ist unberührt. Wieder einschalten: Workflow „Deploy Worker“ erneut starten.
- **Proxy zurücknehmen:** Die DNS-Einträge aus Schritt 3 auf **DNS only** stellen. Ohne Proxy
  läuft auch der Worker nicht. Falls Lovable dann wieder einen A-Eintrag verlangt: Domain in
  Lovable ohne die Proxy-Option neu verbinden.
- Das Pages-Projekt kann bestehen bleiben, es ist wegen `noindex` für Suchmaschinen unsichtbar.
