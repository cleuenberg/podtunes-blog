# Prompts für Lovable (podtunes-App)

Diese Prompts schickst du selbst an Lovable, **bevor** du die Worker-Route aktivierst
(Schritt 7 in [setup-cloudflare.md](setup-cloudflare.md)).

## 1. Impressum und Datenschutz

Die Seiten liegen in der App und gelten auch für den Blog. Der Footer des Blogs verlinkt auf
`/imprint` und `/privacy`, die Pfade müssen also genau so heißen.

```
Bitte lege zwei Seiten an: /imprint und /privacy.
Sie gelten für die App und für den Blog unter podtunes.app/blog.

1. Beide Seiten nur auf Englisch, mit den Titeln „Imprint“ und „Privacy Policy“.
   Verlinke sie auf jeder Seite gut sichtbar (Footer oder Menü) und nimm sie in die
   Sitemap auf. Inhaltlich gelten deutsches Recht (§ 5 DDG) und die DSGVO.
2. Setze für Name, Anschrift und Kontakt deutlich markierte Platzhalter ein.
   Erfinde keine Angaben.
3. Prüfe für die Datenschutzerklärung zuerst im Code, welche Daten die App wirklich
   verarbeitet: Server und Datenbank, Browser-Speicher, Cookies, Wallet-Verbindung (NWC),
   Boosts, Nostr, Feedback-Funktion, Audio und Bilder von fremden Servern, Podcast Index
   und weitere externe Dienste. Beschreibe nur, was es wirklich gibt, und liste mir auf,
   was du gefunden hast.
4. Ergänze einen Abschnitt zum Blog: Hosting über Cloudflare (Server-Logs mit IP-Adresse),
   Audio von fremden Servern erst nach Klick auf Play (je nach Feed auch über OP3),
   Hell/Dunkel-Einstellung nur im Browser gespeichert, keine Tracker.

Ändere sonst nichts.
```

Danach die Platzhalter ersetzen und die Texte prüfen lassen. Der Entwurf ist keine Rechtsberatung.

## 2. Blog anbinden

Stand 21.12.2026: Die App hat keinen Service Worker (`/sw.js` liefert 404, kein PWA-Plugin in
`package.json`), nur ein Web-App-Manifest. Punkt 1 im Prompt ist deshalb vermutlich schnell erledigt,
bleibt aber drin, falls Lovable inzwischen einen eingebaut hat.
`public/robots.txt` gibt es bereits.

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

## Danach prüfen

- In der App auf „Blog“ klicken: Solange der Worker noch nicht aktiv ist, zeigt podtunes.app
  unter `/blog/` noch nicht den Blog. Das ist bis Schritt 7 richtig.
- `https://podtunes.app/robots.txt` enthält die Sitemap-Zeile.
- `https://podtunes.app/imprint` und `https://podtunes.app/privacy` laden und enthalten keine
  Platzhalter mehr.
