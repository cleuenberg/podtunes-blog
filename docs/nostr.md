# Artikel auf Nostr und Social-Texte

Alles hier läuft nur auf deinem Rechner. Der geheime Schlüssel (`nsec…`) bleibt in deiner
Signer-App. Gib ihn nie in ein Terminal, eine Datei oder GitHub ein.

## Einmalig: Signer verbinden

Du brauchst eine Signer-App, die NIP-46 („Nostr Connect“, „Bunker“) unterstützt, zum Beispiel Amber
auf Android oder nsec.app im Browser, mit dem Konto, unter dem die Artikel erscheinen sollen.

```bash
pnpm nostr:connect
```

- **Mit QR-Code:** Enter drücken, den Code in der App scannen oder die Adresse `nostrconnect://…`
  dort einfügen. Du hast fünf Minuten Zeit.
- **Mit Adresse:** Die App zeigt eine Adresse `bunker://…`. Diese einfügen und Enter drücken.

In der App bestätigen. Am Ende steht `Connected as npub1…`. **Prüfe, ob das dein Konto ist.**
Angefragt wird nur das Recht, Artikel (kind 30023) zu signieren. Am sichersten lässt du die App jedes
Mal nachfragen.

Die Verbindung liegt in `.nostr/session.json` und kommt nicht ins Repo. Sie enthält deinen Schlüssel
nicht. Zum Trennen die Verbindung in der App entfernen und die Datei löschen.

## Artikel veröffentlichen

Der Artikel muss `published` und **live** sein. Zuerst ansehen, was veröffentlicht würde:

```bash
pnpm nostr:publish <slug> --dry-run
```

Dann veröffentlichen:

```bash
pnpm nostr:publish <slug>
```

Das Skript zeigt den Text, fragt nach (`yes`) und wartet auf deine Bestätigung in der App. Danach
steht die Event-ID als `nostrEventId` im Artikel. Diese Änderung über einen Pull Request nach `main`
bringen.

- **Endgültig:** Nostr-Events lassen sich nicht verlässlich löschen.
- **Korrigieren:** Artikel ändern, live bringen und das Skript erneut ausführen. Apps zeigen dann die
  neue Fassung.
- **Relays:** Es reicht, wenn eines den Artikel annimmt. Eigene Liste über `NOSTR_RELAYS` in der
  `.env`.
- **Künstler erwähnen:** Steht bei `artists` ein `npub`, wird die Person verlinkt und meist
  benachrichtigt. Den npub vorher auf ihrer Website prüfen.
- **Player und Bilder** gibt es auf Nostr nicht. Musik wird zu Links nach podtunes, Bilder im Text
  entfallen, das Vorschaubild bleibt.

## Social-Texte

```bash
pnpm social <slug>
```

Schreibt einen Text für Instagram und eine kurze Nostr-Notiz nach `social/<slug>.txt`. Gepostet wird
nichts, und der Ordner kommt nicht ins Repo. Die Texte bestehen aus Titel, Beschreibung, Künstlern
und Tags des Artikels, also vor dem Posten gern persönlicher machen.
