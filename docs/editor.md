# Artikel schreiben mit Keystatic

Der Editor läuft nur lokal auf deinem Rechner und schreibt direkt in die Dateien dieses Repos.
Online ist er nicht erreichbar.

## Starten

```bash
pnpm dev
```

- Editor: <http://127.0.0.1:4321/keystatic>
- Blog mit allen Entwürfen: <http://127.0.0.1:4321/blog/>

## Artikel anlegen

1. **Articles → Add**, dann Titel und Beschreibung ausfüllen. Der Slug entsteht aus dem Titel
   und ist die Adresse des Artikels: `/blog/<slug>/`. Nach der Veröffentlichung nicht mehr ändern.
2. Text schreiben. Bilder fügst du über das Bild-Symbol ein, Bausteine wie die Hinweisbox
   (**Callout**) über den **+**-Knopf rechts in der Werkzeugleiste.
   **Nach dem Einfügen erst in die Box klicken, dann tippen.** Sonst fügt jede Leertaste eine
   weitere Box ein (Eigenheit von Keystatic).
3. **Create** oder **Save** speichert die Datei. Das Pfeil-Symbol oben rechts öffnet die Vorschau.

## Musik einbinden

Über den **+**-Knopf gibt es drei Bausteine:

- **Track:** ein Song mit Player. Feed-GUID ist die `podcast:guid` des Albums oder der Single,
  Item-GUID die `guid` des Songs. Ohne Item-GUID erscheint der erste Song.
- **Album:** Cover und Trackliste mit Player.
- **Artist card:** Name, Bild und Links. Trag bei „Feed GUID of a release“ die GUID eines
  Albums oder einer Single des Künstlers ein. Das Bild kommt dann aus dem Publisher-Feed, auf den
  der Release verweist, und ersatzweise aus dessen Cover. Mit einer Bild-URL überschreibst du das.
  Die podtunes-ID steht in der Adresse der Künstlerseite: `podtunes.app/artists/<id>`.

GUIDs findest du auf podcastindex.org oder im Feed. „Open in podtunes“ und „Boost“ führen auf die
passende Seite der App. Für echte Daten braucht der Build `PODCAST_INDEX_KEY` und
`PODCAST_INDEX_SECRET` in der `.env`. Ohne sie und bei unbekannten Feeds erscheint eine einfache
Karte mit Link, und der Build meldet eine Warnung. Beispiele stehen in
`src/content/posts/podtunes-2026-demuted.mdx` (Track und Album).

## Status

| Status    | Lokal und in Cloudflare-Previews | Live-Blog |
| --------- | -------------------------------- | --------- |
| Draft     | sichtbar, mit Banner             | nein      |
| Review    | sichtbar, mit Banner             | nein      |
| Published | sichtbar                         | ja        |

**Published** braucht ein Datum bei „Published on“, sonst bricht der Build mit einer Meldung ab.
Live geht ein Artikel erst, wenn die Änderung in `main` gemergt ist. Ein Datum in der Zukunft
verzögert die Veröffentlichung nicht.

## Wo liegt was?

- Artikel: `src/content/posts/<slug>.mdx`
- Bilder: `src/assets/posts/<slug>/`
- Autoren: `src/content/authors/`
