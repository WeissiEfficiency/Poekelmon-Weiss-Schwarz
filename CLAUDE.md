# CLAUDE.md

Soul-Link-Dashboard für alle Pokémon-Hauptspiele (Gen 1 bis 9, deutsch, Standard Schwarz/Weiß, der Admin wählt das Spiel) mit 2 bis 6 Spielern (`playerCount` in `config.js`). Statische Seite ohne Build-Schritt, läuft auf GitHub Pages, speichert live in Firebase Firestore. Andere Gruppen richten eigene Kopien mit `tools/setup.py` ein (Anleitung `docs/INSTALLATION.md`), deshalb keine Namen, UIDs oder Projektdaten in Code und Doku, nur in `config.js` und `backups/`.

**Einstieg in jede Session:** `docs/BACKLOG.md`, Abschnitt „Aktueller Stand“.

## Befehle

- Lokal starten: `python3 -m http.server 8000`, dann http://localhost:8000 (mit `?test=1&demo=1`: Testmodus mit Beispieldaten)
- Syntax prüfen: `for f in js/*.js; do node --check $f; done` (Node 22 oder neuer, erkennt die ES-Module selbst)
- Klicktest (vor jedem Commit mit Änderungen an `index.html`, `css/` oder `js/`): `python tools/test.py` (braucht Chrome, Edge oder Brave; läuft auch als GitHub Action)
- Version setzen (vor jedem Commit mit Änderungen an `index.html`, `css/` oder `js/`): `python tools/bump.py`
- Deploy: Push auf `main`, GitHub Pages veröffentlicht automatisch.

## Dateien

- `index.html`: Markup aller Bereiche
- `css/style.css`: Design (Tokens in `:root`, Themes Pokédex (Standard, immer hell), Nacht (Pokédex dunkel, `data-dark`), Pastell, Lovecraft, Game Boy, Pokémon-Center als `:root[data-theme=…]` am Dateiende; Spielfarben über `<html data-game>`; Umschalter nur für den Admin)
- `js/app.js`: Kern als ES-Modul und Einstieg (Routen, Team, Run, Eingaben, Anmeldung, Start). Daneben die Module `state.js` (Grundwerte, Zustand `S`, `TEST`, `APP_V`), `util.js` (Helfer, `toast`, `vt` für weiche Übergänge), `search.js` (Pokémon-Suche, Sprites, Shinys), `store.js` (Speicher-Adapter, Firebase modular), `fx.js` (Fang, Feuerwerk), `weak.js` (Schwächen-Karte), `stats.js` (Auswertung mit Diagrammen), `layout.js` (Klappen, Verschieben, Seitenleiste), `eggs.js` (Easter Eggs, Deko, Töne), `palette.js` (Befehlsleiste Strg+K), `demo.js` (Beispieldaten für `?test=1&demo=1`)
- `js/early.js`: klassisches Skript im `<head>` nach `config.js`: Theme vor dem ersten Zeichnen, Content-Security-Policy
- `js/games.js`: Spiele für den Spiele-Schalter (Region, Generation, Dex-Bereich, Standard-Routen, Level-Caps)
- `js/pokemon.js`: 1025 deutsche Pokémon-Namen (Gen 1 bis 9), Index + 1 = Dex-Nummer
- `js/types.js`: Typen aller Pokémon und Regionalformen für die Schwächen-Karte, die Team-Leiste und die Routen (aus PokeAPI erzeugt)
- `js/evo.js`: Entwicklungsreihe (`POKE_CHAIN`, Dupe-Hinweis) und Vorstufe (`POKE_FROM`, Entwickeln-Knopf) jedes Pokémon (aus PokeAPI erzeugt)
- `config.js`: Einstellungen dieser Installation (Firebase-Werte, `playerCount`, `adminUid`, `autoBackupUrl`), erzeugt von `tools/setup.py`; Platzhalter `DEIN-PROJEKT` = lokaler Modus
- `firestore.rules.template`: Quelle der Firestore-Regeln mit Platzhalter `__ADMIN_UID__`. Hier ändern, dann `python tools/setup.py --rules`
- `firestore.rules`: daraus erzeugt, wird in der Firebase-Konsole eingefügt (nicht automatisch)
- `tools/setup.py`: Einrichtung für eine Gruppe (config.js, firestore.rules, Admin-UID, Spieleranzahl, Backups leeren)
- `tools/bump.py`: neue Versionsnummer in `index.html` (`data-v`, `?v=`), `js/state.js` (`APP_V`) und in allen `import`-Zeilen der Module, gegen gemischte Browser-Caches
- `tests/smoke.html` + `tools/test.py` + `.github/workflows/test.yml`: Klicktest im Testmodus (`index.html?test=1`, nur lokaler Speicher). Neue Abläufe dort mit abdecken
- `tools/backup.py` + `.github/workflows/backup.yml`: tägliches Auto-Backup nach `backups/` (nicht von Hand bearbeiten). Bei `privateRead: true` läuft es stattdessen im privaten Backup-Repo (`tools/private-backup.yml`, Dienstkonto)

## Konventionen

- Kein Framework, kein Build, keine npm-Abhängigkeiten. Firebase (modulares SDK als ES-Module von gstatic) wird nur geladen, wenn `config.js` ausgefüllt ist. Module importieren sich gegenseitig mit `?v=<Version>`; ein neues Modul braucht eine `import`-Zeile mit `?v=` (bump.py zieht sie nach). Auf Modulebene nur Funktionen definieren und Listener anhängen, keine Werte anderer Module lesen (Auswertungsreihenfolge bei zyklischen Importen); Grundwerte gehören nach `state.js`.
- UI-Texte und Doku auf Deutsch, Spielbegriffe mit deutschen Namen (Orte, Pokémon, Trainer). Code-Bezeichner englisch.
- Spieler nie fest auf drei: Schleifen über `NP` bzw. `IDX`, Schlüssel aus `P`, Standardwerte über `perPlayer()`. Farben `--p0` … `--p5` in jedem Theme.
- Datenmodell siehe `docs/ARCHITEKTUR.md`. Neue Felder immer mit Standardwert in `defMeta()` bzw. beim Anlegen von Routen ergänzen, alte Daten müssen weiter laden (z. B. `nickOf()` liest Spitznamen aus Altdaten). Neue Felder außerdem in `firestore.rules.template` erlauben, `python tools/setup.py --rules` ausführen und die Regeln in der Firebase-Konsole neu veröffentlichen, sonst lehnt Firestore jedes Speichern des Dokuments ab.
- Schreibzugriffe nur über `patchRoute()` / `patchMeta()` (gebündelt, 450 ms Verzögerung), nie direkt aus Render-Funktionen.
- Schreibrechte im Firebase-Modus: Google-Anmeldung, Admin-UID in `config.js` und `firestore.rules` (beide über `tools/setup.py --admin`), Freigaben in `access/main` (siehe `docs/ARCHITEKTUR.md`). Admin-only-Bereiche über `applyRole()` steuern.
- Farben nur über CSS-Variablen, nie fest in Bausteinen, sonst bricht ein Theme. Sprüche je Theme in `THEME_TXT` (`js/app.js`). Neue externe Quellen (Skripte, Bilder, APIs) in der CSP in `js/early.js` erlauben.
- Die gleiche Seite läuft auch als claude.ai-Artifact (Speicher-Adapter `makeArtifactStore`). Nichts einbauen, das nur mit Firebase funktioniert, ohne den Artifact- und Lokal-Modus zu bedenken.

## Nach Änderungen

Backlog und CHANGELOG aktualisieren; Architektur nur bei Struktur- oder Datenmodelländerungen.
