# Redaktionsablauf

Von der Idee bis zum Artikel. Nichts davon veröffentlicht etwas von selbst: Ein Artikel geht erst
online, wenn du `status: published` setzt und den Pull Request mergst.

| Schritt          | Wer             | Was passiert                                                         |
| ---------------- | --------------- | -------------------------------------------------------------------- |
| 1. Vorschläge    | GitHub, montags | Ein Issue „Themenvorschläge KW xx“ mit 5 bis 8 Ideen                 |
| 2. Auswahl       | du              | „Entwurf anfordern“ anklicken, Hinweise ergänzen, Issue absenden     |
| 3. Entwurf       | Claude          | Pull Request mit `status: draft`, dazu eine Vorschau von Cloudflare  |
| 4. Überarbeitung | du              | Hören, werten, prüfen, `TODO` erledigen                              |
| 5. Freigabe      | du              | `status: published` und `publishedAt` setzen, mergen                 |
| 6. Nostr, Social | du              | Lokal veröffentlichen und Texte erzeugen, siehe [nostr.md](nostr.md) |

Regeln für die Texte stehen in [editorial-guidelines.md](editorial-guidelines.md), der Aufbau je
Kategorie in [templates/](templates/).

**Alles ist öffentlich:** Issues, Entwürfe und Vorschauen kann jeder lesen. Vertrauliches gehört
nicht hinein.

## Einmalig einrichten

### 1. Secrets

GitHub → Repo `podtunes-blog` → **Settings → Secrets and variables → Actions → New repository
secret**. Drei Einträge:

| Name                      | Wert                         |
| ------------------------- | ---------------------------- |
| `PODCAST_INDEX_KEY`       | wie in deiner lokalen `.env` |
| `PODCAST_INDEX_SECRET`    | wie in deiner lokalen `.env` |
| `CLAUDE_CODE_OAUTH_TOKEN` | Token aus dem Befehl unten   |

Das Token für Claude erzeugst du im Terminal, ohne etwas dauerhaft zu installieren:

```bash
npx @anthropic-ai/claude-code setup-token
```

Der Befehl öffnet den Browser zur Anmeldung mit deinem Claude-Abo und zeigt danach das
Token. Es ist wie ein Passwort zu behandeln und läuft irgendwann ab. Schlägt der Entwurf mit einem
Anmeldefehler fehl, ein neues erzeugen und das Secret ersetzen. Entwürfe zählen auf das
Nutzungslimit deines Abos.

### 2. Pull Requests durch Actions erlauben

**Settings → Actions → General → Workflow permissions:** Haken bei **„Allow GitHub Actions to create
and approve pull requests“**, dann **Save**. „Read repository contents“ bleibt ausgewählt.

Ohne den Haken landet der Entwurf in einem Branch, und du öffnest den Pull Request über den Link im
Issue selbst.

### 3. `main` schützen

**Settings → Rules → Rulesets → New ruleset → New branch ruleset:**

- **Ruleset name:** `main`
- **Enforcement status:** Active
- **Target branches:** Add target → Include default branch
- Haken bei **Restrict deletions** und **Block force pushes**
- Haken bei **Require a pull request before merging**, _Required approvals_ auf **0**. Deinen eigenen
  Pull Request kannst du nicht selbst genehmigen, mit 1 wärst du ausgesperrt.
- Haken bei **Require status checks to pass**, dann über **Add checks** den Eintrag
  **Lint, check, build** auswählen

Damit kommt nichts mehr ungeprüft nach `main`, auch kein veröffentlichter Artikel mit `TODO`. Mergen
kann nur, wer Schreibrechte im Repo hat, also nur du.

### 4. Erster Lauf

**Actions → Topic ideas → Run workflow.** Er legt die Labels `themenvorschlag` und `entwurf` an und
öffnet das erste Issue. Danach läuft er jeden Montagmorgen.

## Entwurf anfordern

Entweder im Vorschlags-Issue auf **Entwurf anfordern** klicken oder **Issues → New issue →
Artikelentwurf anfordern** für ein eigenes Thema. Je mehr du unter „Hinweise“ schreibst (Quellen,
Blickwinkel, eigene Eindrücke), desto besser wird der Entwurf. Nach einigen Minuten steht der Link
zum Pull Request als Kommentar im Issue.

Gestartet wird nur, wenn **du** das Issue angelegt und das Label gesetzt hast. Issues anderer Leute
lösen nichts aus.

Für einen neuen Versuch das Label `entwurf` entfernen und wieder setzen. Ein früherer Entwurf wird
nicht überschrieben.

## Überarbeiten

GitHub hält die CI bei automatisch erstellten Pull Requests an. Klicke im Pull Request unten auf
**Approve workflows to run**. Ohne grüne CI lässt er sich nicht mergen.

- **Auf GitHub:** im Pull Request unter „Files changed“ die Datei über „…“ → „Edit file“ öffnen.
- **Im Editor:** lokal in den Branch wechseln und Keystatic öffnen, siehe [editor.md](editor.md).

  ```bash
  gh pr checkout <Nummer>
  ```

  ```bash
  pnpm dev
  ```

`pnpm check:articles` prüft alle Artikel: kein `TODO` in veröffentlichten, kein Code und kein HTML,
keine Bilder von fremden Servern.

## Wie die Automatik abgesichert ist

- Claude liest beim Schreiben fremde Texte (Feeds, Webseiten). Dieser Teil hat deshalb nur Leserechte
  im Repo, keine Kommandozeile und darf nur Artikeldateien anlegen.
- Ein zweiter Teil ohne KI prüft die eine neue Datei und öffnet den Pull Request. Andere Änderungen
  werden verworfen.
- Der Nostr-Schlüssel ist nirgends bei GitHub hinterlegt.

## Vorschläge lokal ausprobieren

```bash
pnpm research
```

Zeigt die Vorschläge im Terminal, ohne ein Issue anzulegen. Die Themenliste für Anleitungen steht in
`scripts/guide-ideas.json` und lässt sich dort ergänzen.
