# Redaktionsrichtlinien

Diese Datei gilt für alle Artikel und ist zugleich die Arbeitsanweisung für KI-Entwürfe. Die
Artikel selbst sind auf **Englisch**. Vorbild für Ton und Aufbau sind die veröffentlichten Artikel
in `src/content/posts/`.

## Grundregeln

1. **Fakten nur aus belegten Quellen:** Feed-Daten und verlinkte Webseiten. Jede benutzte Quelle
   steht mit Titel und URL in `sources`. Was sich nicht belegen lässt, bleibt draußen oder wird als
   `TODO` markiert.
2. **Keine erfundenen Zitate, Meinungen oder Hörerlebnisse.** Zitate nur wörtlich aus einer
   verlinkten Quelle, kurz und mit Nennung. Eine KI hat die Musik nicht gehört und schreibt nichts,
   was danach klingt („the bass hits hard“, „we love“).
3. **Wertungen macht Christian.** Wo eine Einschätzung hingehört, steht ein eigener Absatz:

   `TODO: own take on the sound of the album`

4. **Offene Punkte** ebenso: `TODO: check whether the band is still active`.
5. **Geschlecht und Pronomen** von Personen nur, wenn eine Quelle sie nennt, sonst „they“ oder der
   Name.
6. **Persönliche Verbindungen** zu einem Release legt `disclosure` offen. Ein Entwurf kann das nicht
   wissen und schreibt deshalb `TODO: any personal connection to disclose?` ans Ende.
7. **Keine Finanzberatung.** Boosts und Sats erklären, aber keine Kurse, Prognosen oder Empfehlungen.
8. **KI-Musik:** Nennt ein Feed KI-Beteiligung, steht das im Artikel. Sonst nichts unterstellen.

## Ton und Sprache

- Kundig, freundlich, zugänglich. Nicht werblich, keine Superlative ohne Beleg.
- Kurze Sätze, konkrete Angaben (Namen, Zahlen, Daten) statt Floskeln.
- Fachbegriffe beim ersten Mal in einem Halbsatz erklären: Value4Value, boost, sats, feed, Nostr.
- Quellen einmal nennen, nicht in jedem Satz „according to the feed“. Auch `description` handelt vom
  Thema, nicht vom Feed.
- Jeder Satz sagt etwas Neues. Keine Füllsätze wie „The title track is the second song“.
- Den interessantesten belegten Punkt nach vorn stellen. Beschreibungen der einzelnen Titel mitlesen,
  dort stehen oft Einflüsse und Entstehung.
- Album, EP oder Single so nennen, wie es der Feed tut. Widerspricht er sich, `TODO: album or EP?`.
- Vermeiden: „dive into“, „game changer“, „in today's world“, rhetorische Fragen in Serie,
  Gedankenstriche als Stilmittel, Zusammenfassungen, die nur wiederholen.
- US-Schreibweise. Songtitel in Anführungszeichen, Albumtitel ebenso.
- Länge: 500 bis 900 Wörter, Guides so lang wie nötig.

## Frontmatter

| Feld          | Regel                                                                           |
| ------------- | ------------------------------------------------------------------------------- |
| `title`       | konkret, höchstens etwa 60 Zeichen                                              |
| `description` | höchstens 160 Zeichen, sagt, was man erfährt                                    |
| `category`    | `artists`, `albums`, `scene`, `guides` oder `inside`                            |
| `tags`        | 2 bis 4, vorhandene Tags bevorzugen                                             |
| `lang`        | `en`                                                                            |
| `status`      | im Entwurf immer `draft`. Nur Christian setzt `published` und `publishedAt`     |
| `aiAssisted`  | im Entwurf immer `true`                                                         |
| `cover`       | im Entwurf weglassen, Christian wählt das Bild                                  |
| `artists`     | Name und `feedGuid`, `npub`, wenn er im Feed oder auf der eigenen Website steht |
| `sources`     | alle benutzten Quellen mit `title` und `url`                                    |

Der Dateiname ist die Adresse: `src/content/posts/<kurzer-slug>.mdx`, nur Kleinbuchstaben, Ziffern
und Bindestriche.

## Musik einbinden

Nur mit GUIDs aus den Feed-Daten, nie erfunden. Jede Komponente in einer eigenen Zeile, mit einem
lesbaren `title` für den Fall, dass der Feed nicht erreichbar ist:

```mdx
<Album feedGuid="…" title="Album – Artist" />

<Track feedGuid="…" itemGuid="…" title="Song – Artist" />

<ArtistCard name="Artist" feedGuid="…" />

<Callout type="note" title="Good to know">
  Text
</Callout>
```

Andere Komponenten, HTML, `import`, `export` und geschweifte Klammern sind in Artikeln nicht
erlaubt. `pnpm check:articles` prüft das, ebenso, dass kein veröffentlichter Artikel noch `TODO`
enthält.

## Vor der Veröffentlichung (Christian)

- [ ] Musik selbst gehört, Wertungen selbst geschrieben, alle `TODO` erledigt
- [ ] Fakten und Zitate an den Quellen geprüft
- [ ] Persönliche Verbindung in `disclosure` offengelegt
- [ ] Titelbild mit Alternativtext, Rechte geklärt
- [ ] Vorschau in hell und dunkel angesehen, Musik abgespielt
- [ ] `status: published` und `publishedAt` gesetzt
