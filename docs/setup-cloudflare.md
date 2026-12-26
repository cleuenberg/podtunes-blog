# Blog unter podtunes.app/blog einrichten

Diese Schritte führst du selbst aus. Claude legt keine Konten, DNS-Einträge oder Routen an.
Reihenfolge einhalten: Die App muss hinter dem Cloudflare-Proxy laufen, **bevor** der Worker
aktiv wird.

```
Besucher → podtunes.app (Cloudflare, Proxy)
             ├─ /blog*  → Worker podtunes-blog-proxy → podtunes-blog.pages.dev
             └─ alles andere → Lovable (unverändert)
```

**Stand am 26.12.2026:** Schritt 1 und 2 sind erledigt. podtunes.app zeigt noch per A-Eintrag
direkt auf Lovable (`185.158.133.1`, DNS only), läuft also noch nicht über den Proxy.

Schritt 1 bis 3 ändern nichts am Betrieb der App. Ab Schritt 4 kann sie **kurz ausfallen**,
plane dafür eine ruhige Zeit ein.

## 1. DNS-Zone bei Cloudflare ✓

Im Cloudflare-Dashboard ist podtunes.app als Zone **Active**. Die Nameserver sind
`connie.ns.cloudflare.com` und `guss.ns.cloudflare.com`.

## 2. Pages-Projekt anlegen ✓

1. Cloudflare → **Workers & Pages → Create application**. Dort ganz unten auf der Seite den Link
   zu **Pages** nehmen („Get started“ oder „Continue to Pages“), dann **Import an existing Git
   repository**.

   Fragt das Formular nach einem Bereitstellungsbefehl (`npx wrangler deploy`) oder einem
   API-Token, ist es das Formular für einen **Worker**. Dann zurück und den Link zu Pages nehmen.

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
   - [ ] `https://podtunes-blog.pages.dev/blog/` zeigt den Blog. Dass `/` auf `/blog/`
         weiterleitet, ist richtig: So sind die Pfade dieselben wie unter podtunes.app.
   - [ ] `curl -sI https://podtunes-blog.pages.dev/blog/ | grep -i x-robots` zeigt
         `x-robots-tag: noindex`.
   - [ ] **Settings → Builds → Preview deployments:** „All non-production branches“ ist an.
         Ein Pull Request bekommt dann einen Kommentar mit Preview-URL. Previews zeigen auch
         Entwürfe.

Falls der Build an pnpm scheitert (alte Version erkannt): Build command auf
`npx -y pnpm@12.30.1 install --frozen-lockfile && npx -y pnpm@12.30.1 build` setzen und die
Variable `SKIP_DEPENDENCY_INSTALL` mit Wert `1` ergänzen.

## 3. Prompts an Lovable

Beide Prompts aus [lovable-prompt.md](lovable-prompt.md) an Lovable schicken und das Ergebnis in der
Vorschau prüfen: Rechtsseiten und Anbindung des Blogs. Den Blog-Link am besten erst kurz vor Schritt 7 veröffentlichen, bis dahin führt
er ins Leere.

## 4. Domain in Lovable neu verbinden

Den Proxy-Modus wählt man in Lovable beim Verbinden. Einen Schalter für eine schon verbundene
Domain nennt die [Lovable-Doku](https://docs.lovable.dev/features/custom-domain-connect) nicht.
Deshalb: trennen und neu verbinden. Bis Schritt 5 fertig ist, kann die App unter podtunes.app
ausfallen. Mach beide Schritte direkt nacheinander.

1. **Vorher sichern:** Screenshot aller DNS-Einträge in Cloudflare (**DNS → Records**), oder dort
   **Import and Export → Export**.
2. Lovable → Projekt podtunes → **Domains** → Menü (drei Punkte) bei podtunes.app →
   **Disconnect**.
3. Domain neu verbinden: `podtunes.app` eingeben → **Continue** → **Root domain** →
   **Advanced** aufklappen → **„Uses Cloudflare or similar proxy“** → **Connect domain**.
   Die Weiterleitung von `www` anlassen.
4. **Set up DNS** (oder drei Punkte → **Setup instructions**) öffnen. Lovable zeigt je einen
   CNAME-Eintrag für `podtunes.app` und `www.podtunes.app`.

## 5. DNS-Einträge in Cloudflare

Cloudflare → podtunes.app → **DNS → Records**:

1. Den A-Eintrag für `@` (`185.158.133.1`) löschen und den **CNAME** für `@` mit dem Ziel aus
   Lovable anlegen, **Proxy status: Proxied** (orange Wolke). Cloudflare erlaubt einen CNAME auf
   der Hauptdomain (CNAME-Flattening).
2. Den Eintrag für `www` auf das Ziel aus Lovable ändern, ebenfalls **Proxied**.
3. Nach der ersten Prüfung zeigt Lovable eventuell zusätzlich einen **TXT-Eintrag**, dessen Name
   mit `_cf-custom-hostname` beginnt. Auch diesen anlegen. Schau dafür nach ein paar Minuten noch
   einmal in die Setup instructions.
4. **MX-Einträge und den SPF-Eintrag (`v=spf1 …`) nicht ändern**, sie gehören zu deiner E-Mail.
5. **SSL/TLS → Overview:** Modus **Full (strict)**.
6. **Speed → Optimization:** **Rocket Loader aus.** Er schreibt Skripte um und kann die App und
   den Player stören.
7. Warten, bis Lovable für die Domain **Active** zeigt. Lovable sieht den CNAME hinter dem Proxy
   nicht, „Active“ allein beweist also nicht, dass alles stimmt. Deshalb Schritt 6.

SSL-Modus und Rocket Loader gelten für die **ganze Zone**, also auch für andere Projekte unter
podtunes.app, die über den Proxy laufen (z. B. podtunes Studio). Diese danach kurz mitprüfen.

## 6. App prüfen, bevor der Worker kommt

In einem privaten Fenster:

- [ ] `https://podtunes.app/` lädt, `https://www.podtunes.app/` leitet dorthin weiter.
- [ ] Der Proxy ist aktiv: `dig +short podtunes.app` zeigt **nicht** mehr `185.158.133.1`.
- [ ] Suche, Album öffnen, Track abspielen.
- [ ] Wallet per NWC verbinden und einen kleinen Boost senden, Boost-Note erscheint.
- [ ] Ein Deep Link wie `https://podtunes.app/g/<feedGuid>` leitet weiter.
- [ ] `https://podtunes.app/blog/` zeigt noch nicht den Blog, sondern die App.

Klappt etwas nicht, siehe Rückbau. Bei Cloudflare-Fehler 1001 oder 1003 zuerst die CNAME-Ziele
mit den Angaben in Lovable vergleichen.

## 7. Worker ausspielen

1. Die Änderungen aus Schritt 3 in Lovable veröffentlichen. `https://podtunes.app/imprint` und
   `https://podtunes.app/privacy` müssen fertig und ohne Platzhalter sein: Der Blog verlinkt darauf,
   und ab hier ist er öffentlich.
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

## 8. Prüfen, dass alles läuft

- [ ] `https://podtunes.app/blog` leitet mit 301 auf `/blog/`.
- [ ] `https://podtunes.app/blog/` zeigt den Blog, ohne `x-robots-tag`:
      `curl -sI https://podtunes.app/blog/ | grep -i robots` gibt nichts aus.
- [ ] `https://podtunes.app/blog/rss.xml` und `https://podtunes.app/blog/sitemap-index.xml`
      laden. Feed prüfen mit https://validator.w3.org/feed/.
- [ ] Impressum und Datenschutz im Footer des Blogs öffnen die Seiten der App.
- [ ] Der Blog setzt keine Cookies: `curl -sI https://podtunes.app/blog/ | grep -i set-cookie` gibt
      nichts aus. Erscheint `__cf_bm`, in Cloudflare unter **Security → Bots** den **Bot Fight Mode**
      ausschalten.
- [ ] App unter `/`, `/g/<feedGuid>` und einer Künstlerseite funktioniert unverändert.
- [ ] Einen Artikel teilen, etwa in einem Nostr-Client oder mit https://www.opengraph.xyz:
      Vorschaubild erscheint.
- [ ] Danach die Google Search Console einrichten, siehe README.

## Rückbau

- **Blog abschalten:** Cloudflare → Workers & Pages → `podtunes-blog-proxy` →
  **Settings → Domains & Routes** → Route `podtunes.app/blog*` entfernen. Sofort wirksam, die App
  ist unberührt. Wieder einschalten: Workflow „Deploy Worker“ erneut starten.
- **Proxy zurücknehmen:** Den Proxy-Status der Einträge aus Schritt 5 auf **DNS only** stellen.
  Ohne Proxy läuft auch der Worker nicht.
- **Ganz zurück zum alten Stand,** falls die App damit nicht läuft: Domain in Lovable trennen und
  **ohne** die Proxy-Option neu verbinden. Dann in Cloudflare die CNAME-Einträge löschen und die
  Einträge aus Lovables Setup instructions anlegen (bisher: A-Eintrag für `@` auf
  `185.158.133.1`, `www` als CNAME auf `podtunes.app`, TXT `_lovable`), alle **DNS only**.
- Das Pages-Projekt kann bestehen bleiben, es ist wegen `noindex` für Suchmaschinen unsichtbar.
