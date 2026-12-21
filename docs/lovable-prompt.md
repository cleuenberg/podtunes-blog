# Prompt für Lovable (podtunes-App)

Diesen Prompt schickst du selbst an Lovable, **bevor** du die Worker-Route aktivierst
(Schritt 6 in [setup-cloudflare.md](setup-cloudflare.md)).

Stand 21.12.2026: Die App hat keinen Service Worker (`/sw.js` liefert 404, kein PWA-Plugin in
`package.json`), nur ein Web-App-Manifest. Punkt 1 ist deshalb vermutlich schnell erledigt,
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
  unter `/blog/` die 404-Seite der App. Das ist bis Schritt 6 richtig.
- `https://podtunes.app/robots.txt` enthält die Sitemap-Zeile.
