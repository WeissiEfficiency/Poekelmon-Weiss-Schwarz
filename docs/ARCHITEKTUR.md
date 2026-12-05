# Architektur

## Überblick

Einrichtung für eine neue Gruppe: `docs/INSTALLATION.md` und `tools/setup.py` (schreibt `config.js`, erzeugt `firestore.rules`, setzt Admin-UID und Spieleranzahl, leert `backups/`).


Statische Seite ohne Build. `index.html` lädt im `<head>` `config.js` und `js/early.js` (Theme, Content-Security-Policy), am Ende die Daten `js/games.js`, `js/pokemon.js`, `js/evo.js`, `js/types.js` als klassische Skripte und `js/app.js` als ES-Modul (`type="module"`).

**Module** (alle in `js/`, ohne Build direkt vom Browser geladen):

| Modul | Inhalt |
|---|---|
| `state.js` | Versionsschutz, Spieleranzahl (`NP`, `P`, `IDX`), Spiele (`GAME()`), Zustand `S`, `TEST`. Keine Importe, wird zuerst ausgewertet |
| `util.js` | `$`, `el`, `dm`, `prune`, `clone`, `toast`, `reducedMotion`, `vt` (weiche Übergänge) |
| `app.js` | Kern und Einstieg: Routen-Zeilen, Team, Run, Zähler, Level-Caps, Eingaben, Backup, Anmeldung, Start |
| `search.js` | Pokémon-Suche, Sprites, Shinys, Entwicklungen, Vorschlagsliste |
| `store.js` | Speicher-Adapter, `loadFirebase()` (modulares Firebase-SDK) |
| `fx.js` | Fang-Animation, Feuerwerk |
| `weak.js` | Schwächen-Karte |
| `stats.js` | Auswertung mit Diagrammen |
| `layout.js` | Bereiche klappen und verschieben, Seitenleiste |
| `eggs.js` | Easter Eggs, Deko, Töne, Meilensteine |
| `palette.js` | Befehlsleiste (Strg+K) |
| `demo.js` | Beispieldaten für `?test=1&demo=1`: laufender Run mit Team, Toten, Verpasst und drei früheren Runs. Bei jedem Laden frisch, Änderungen nur im Arbeitsspeicher |

Die Module importieren sich gegenseitig (auch zyklisch, z. B. `app.js` ↔ `eggs.js`). Damit das sicher ist, läuft auf Modulebene nur, was keine Werte anderer Module braucht: Funktionen definieren, Listener anhängen, eigene DOM-Teile anlegen. Grundwerte, die beim Laden gebraucht werden, stehen in `state.js` und `util.js` (beide ohne zyklische Importe). Zuweisungen an Variablen eines anderen Moduls gehen nicht (z. B. `setAllShiny()` statt `allShiny=`).

Beim Start wählt `app.js` einen Speicher-Adapter:

| Modus | Bedingung | Speicher |
|---|---|---|
| Firebase | `config.js` enthält echte Werte (nicht `DEIN-PROJEKT`) | Firestore, live für alle |
| Artifact | Seite läuft auf claude.ai (`window.claude` vorhanden) | Artifact-Datenbank |
| Lokal | sonst, oder wenn Firebase nicht lädt | `localStorage` dieses Browsers |

Alle Adapter bieten dieselben Funktionen: `watchDoc`, `watchCol`, `merge`, `set`, `del`. Der Rest der App kennt den Modus nicht.

## Datenmodell

Drei Sammlungen. Spieler-Schlüssel `p0` … `p5`; wie viele es sind, steht in `config.js` (`playerCount`, 2 bis 6, Standard 3). In `app.js` stehen sie in `P`, die Indizes in `IDX`, die Anzahl in `NP`; `perPlayer()` baut Standardwerte, `buildPlayerUI()` die spielerabhängigen Tabellenköpfe und Run-Ender-Knöpfe. Ab 5 Spielern brechen Routenzellen und Spielerkarten in Zeilen zu drei um (`--np-cols`). Spielernamen stehen nur in `meta.players`, ohne Namen zeigt die Seite „Spieler 1“ usw.

**`meta/main`**
```
players: { p0: { name } , ... }
run:     { no, status: "run"|"lost"|"won", enders: { p0: bool, ... }, where, cause }   // "won" nur per Admin-Knopf
tally:   { p0: { run, death, enc }, ... }      // Basiswerte abgeschlossener Runs
caps:    { beaten: { g1: bool, ... }, lv: { g1: Zahl, ... } }   // lv = manuelle Abweichung
backupAt: ISO-Zeitpunkt der letzten Sicherung oder ""      // gesetzt von „Backup kopieren“ / „Als Datei speichern“
autoBackupAt: ISO-Zeitpunkt oder ""   // letzte Prüfung des Auto-Backups, gesetzt von tools/backup.py mit Dienstkonto
game:     Spiel-ID aus js/games.js, z. B. "pt"           // fehlt = "bw" (Schwarz/Weiß)
nextGame: Spiel-ID für den nächsten Run oder ""
```

**`routes/<id>`** (eine pro Route)
```
order, name, nick, extra?, hint?, custom?, team?          // team: Link steht im Team (zählt nur, solange er lebt)
cells:  { p0: { sp, st: ""|"alive"|"dead"|"miss", lv? }, ... }   // sp = Pokémon, optional; lv = Level 0–100 (0 = keins), nur im Team eingetragen
killer: Spielerindex 0–5 oder -1                              // Encounter getötet von
deaths: { p0: bool, ... }                                     // Tod bei
cause
```
Ältere Routen haben den Spitznamen in `cells.pX.nick`; `nickOf()` liest ihn als Rückfall.

Routen-Status (`status()`): `miss` vor `dead` vor `alive`/`part`/`open`. Verpasst (`miss`) heißt, der Encounter ist verloren: Klick auf ∅ setzt die lebenden Pokémon der anderen auf `dead`, Zurücknehmen belebt sie wieder (außer wer unter „Tod bei“ steht). `dead` und `miss` sind verlorene Links (`isLost()`), stehen im Friedhof und in `history.deadLinks` (bei `miss` mit `killer` = erster, der nicht gefangen hat, und `cause` „nicht gefangen“).

**Run-Status (`runState()`)**: Der Schalter `#runSeg` (Läuft / Verloren / Gewonnen) setzt `run.status` (`""`, `"lost"`, `"won"`); bei „Verloren“ zeigt `#runEnd` Schuldige, Ort und Ursache. „Gewonnen“ ist nur bei `backupAllowed()` wählbar (Admin bzw. Lokal-/Artifact-Modus), oder es ergibt sich ohne Speichern, sobald jede Route außer dem Fossil gespielt ist (`played()`: Status nicht `open` und nicht `part`). „▶ Run N starten“ (`#newRun`, zweimal tippen) erscheint nur bei verloren oder gewonnen und schreibt den abgeleiteten Status in `history`; zurückgesetzt wird erst, wenn dieses Schreiben geklappt hat (`newRunBusy` sperrt Doppelklicks). Speicherfehler laufen über `saveFailed()` (Hinweis, Statusanzeige bleibt auf Warnung bis `saveOk()`). Wechselt der Status während die Seite offen ist auf gewonnen, startet `fireworks()` (Canvas, ca. 9 s, Farben aus den Theme-Variablen, aus bei `prefers-reduced-motion`). Erst zerplatzt eine Rakete zum Pokéball aus `FW_SHAPES` (Buchstaben K/R/W/Y = `--ink`, `--pink`, `--surface`, `--lemon`), danach je eine zu den Figuren der überlebenden Pokémon: `winDex()` nimmt je Spieler bis zu zwei zufällige Pokémon aus komplett lebenden Links (Name per `dexOf()` auf die Dex-Nummer), `spriteShape()` lädt das Sprite von PokeAPI (`SPRITE_URL` Schwarz/Weiß bis #649, sonst `SPRITE_URL_NEW`; raw.githubusercontent.com, CORS offen) und rastert es auf höchstens 44 Pixel. Lädt ein Sprite nicht oder fehlen Pokémon-Namen, springt das Pikachu aus `FW_SHAPES` ein.

**`history/<id>`** (eine pro abgeschlossenem Run, angelegt bei „▶ Run N starten“)
```
no, status, enders, where, cause, endedAt, badges, lastCap, links, game?,
deadLinks: [{ route, nick, mons[Spieleranzahl], killer, deaths, cause }],
perPlayer: { p0: { run, death, enc, miss? }, ... }   // miss: wie oft nicht gefangen (ab 2026-11-26)
```

## Spiele

`js/games.js` legt `window.SOULLINK_GAMES` an: alle Hauptspiele von Rot/Blau bis Karmesin/Purpur (ohne Legenden-Spiele), je mit `id`, `name`, `title`, `region`, `gen`, `maxDex` (+ `extraDex`, z. B. Meltan/Melmetal bei Let's Go), `boost` (Dex-Bereich, den die Suche bevorzugt), `routes` und `caps`. Routen bekommen IDs `r01` … in Listenreihenfolge, Schwarz/Weiß behält seine festen alten IDs (`r42`, `r43`). Cap-IDs (`g1` … `g8`, `e4`, `ch`, `x1`, bei Schwarz/Weiß `n`, `gc`) sind über alle Spiele gleich, weil `caps.beaten` und `caps.lv` in den Regeln höchstens 20 Einträge haben dürfen.

- `gameId()` / `GAME()` lesen `meta.game` (fehlt = `bw`). `caps()`, `seedRoutes()`, `search()` (nur Pokémon bis `maxDex`), `tt()` (Region im Untertitel) und `renderGame()` (Titel, Überschrift, Auswahl) hängen daran.
- **Wechsel** nur durch den Admin (`backupAllowed()`, Auswahl `#gameSel` im Run-Kasten): Ist im Run nichts eingetragen (`runEmpty()`), wechselt `switchGame()` sofort. Sonst merkt sich `meta.nextGame` das Spiel, und „▶ Run N starten“ wechselt nach dem Eintrag in `history`. `switchGame()` schreibt die Routen des neuen Spiels (gleiche IDs werden überschrieben), löscht die übrigen (auch eigene Routen) und setzt alle Caps samt eigener Level zurück (`lv` auf 0 = Standard).
- `history.game` wird nur geschrieben, wenn `meta.game` gesetzt ist; alte Runs ohne Feld gelten als Schwarz/Weiß. Die Auswertung zeigt das Spiel unter der Run-Nummer.
- **Auswertung je Spiel**: Gibt es Runs aus mehr als einem Spiel (inkl. laufendem), erscheint im Kopf der Auswertung `#anaGame` (Filter nur im Browser, `ui.anaGame`, auch ohne Schreibrecht nutzbar). „Alle Spiele“ nimmt die Zähler aus dem Run-Kasten (`totalOf()`, inkl. Startwerten), ein einzelnes Spiel die Summe aus `perPlayer` der gespeicherten Runs plus den laufenden Run, falls er dieses Spiel ist. „Verpasst“ zählt `perPlayer.miss` (ältere Runs ohne Feld: Links mit Ursache „nicht gefangen“, nur der erste Verpasser) plus `missLive()`. „Gestoppt vor“ zählt `lastCap` verlorener Runs.
- Feuerwerk: Sprites bis #649 aus Schwarz/Weiß, danach die Standard-Sprites von PokeAPI (`SPRITE_URL_NEW`).
- Routen und Level sind ein Vorschlag (Level = stärkstes Pokémon des Gegners, Arenaleiter-Namen nach PokéWiki). Korrekturen gehören in `js/games.js`, nicht in die Datenbank.

## Team, Sprites, Dupes

- **Team**: Knopf „☆ Ins Team“ an jeder komplett lebenden Route setzt `routes/<id>.team`. `onTeam()` zählt nur lebende Links, höchstens sechs (`teamIds()`); stirbt ein Link, fällt er automatisch heraus. „▶ Run N starten“ setzt `team` überall zurück. `renderTeam()` zeigt die Leiste `#team` mit Sprites und Typen je Spieler.
- **Typen**: aus `typesOfName()` (Daten der Schwächen-Karte, richtet sich nach der Generation des Spiels). `#teamWarn` meldet nur noch Level über dem nächsten Cap (gleiche Primärtypen spielen nach den Hausregeln keine Rolle).
- **Dupes**: `earlierCatch()` sucht pro Spieler eine frühere Route (kleinere `order`), in der er ein Pokémon derselben Entwicklungsreihe (`POKE_CHAIN` aus `js/evo.js`) gefangen hat (lebt oder tot). Die Zelle zeigt dann „⚠ Dupe“, gesperrt wird nichts.
- **Sprites in Zellen**: `cellExtras()` setzt Sprite (`spriteUrl()`, Schwarz/Weiß-Sprites bis #649, sonst Standard-Sprites von PokeAPI) und Typ-/Dupe-Zeile, sobald der Name einem Pokémon entspricht (`dexOf()`, kennt auch Regionalformen).
- `js/evo.js` ist aus der PokeAPI-Datei `pokemon_species.csv` erzeugt (`POKE_CHAIN` aus `evolution_chain_id`, `POKE_FROM` aus `evolves_from_species_id`); nicht von Hand ändern.
- **Entwickeln**: `nextEvos()` liefert die nächsten Stufen im aktuellen Spiel (`POKE_FROM`), der Knopf ⇧ in der Zelle trägt sie ein (bei mehreren über die Pokémon-Auswahl). `evolvedFrom()` erkennt eine Entwicklung auch von anderen Geräten und lässt das Bild aufleuchten.
- **Level im Team**: `cells.pX.lv`, eingetragen in der Team-Leiste. Über dem nächsten Level-Cap (`nextCap()`/`capLv()`) warnt die Leiste. „▶ Run N starten“ setzt `lv` nur dort auf 0, wo eines steht.

## Schwächen-Karte

Bereich „Schwächen“ unter den Level-Caps. Reiner Anzeige-Zustand (`wk` in `js/weak.js`), nichts wird gespeichert, keine Firestore-Regeln betroffen; funktioniert in allen Modi und auch ohne Schreibrecht.
- **Daten**: `js/types.js` (aus den PokeAPI-CSV-Dateien erzeugt, nicht von Hand bearbeiten) mit `POKE_TYPES` (zwei Zeichen je Dex-Nummer, `a` = Normal … `r` = Fee, `-` = kein Zweittyp), `POKE_TYPES_PAST` (frühere Typen, z. B. vor der Fee) und `POKE_FORMS` (Regionalformen Alola, Galar, Hisui, Paldea mit eigener Typ-Kombination).
- **Typentabelle**: `EFF` (Stand ab Gen 6), `chart(gen)` leitet daraus die Tabellen für Gen 1 (15 Typen, alte Ausnahmen) und Gen 2 bis 5 (17 Typen, Stahl widersteht Geist und Unlicht) ab. Maßgeblich ist `gen` des gewählten Spiels.
- **Eingabe**: Pokémon über dieselbe Vorschlagsliste wie die Routen (`showPk(inp, Einträge)`, `wkSearch()` ergänzt Regionalformen) oder ein bis zwei Typ-Knöpfe.
- **Ausgabe** (`renderWk()`): Angriffstypen nach Faktor, was die Typen des Gegners hart treffen, welche Typen alles aushalten, und „Euer Team“: für jedes lebende Pokémon des Runs (`typesOfName()`, auch „Alola-Vulpix“) der beste Faktor der eigenen Typen und der härteste Treffer vom Typ des Gegners, mit Tipp je Spieler. Fähigkeiten und Items sind nicht eingerechnet.
- Typfarben als `--ty0` … `--ty17` in `:root`, Bausteine setzen `--tyc`.

## Designs (Themes)

Designs mit denselben Bausteinen: `pokedex` (Standard für alle), `nacht` (siehe unten), `pastell`, `lovecraft`, `gameboy` (vier Grüntöne, Bilder und Typen per `filter` grün eingefärbt, Spielerkarten mit Mustern), `center` (Pokémon-Center: Weiß, Rot, Rosa). Gesetzt als `<html data-theme="…">` (im Markup steht `pokedex`).
- **Nacht**: Pokédex dunkel, als `<html data-theme="pokedex" data-dark>`; so gelten alle Pokédex-Regeln, `:root[data-theme="pokedex"][data-dark]` tauscht nur die Tokens (`--ink` hell, Flächen dunkel, `--lemon`/`--mint`/`--sky` dunkel getönt, damit helle Schrift darauf lesbar bleibt). Nur als Wahl im Umschalter (`soullink-theme` = `nacht`); Pokédex bleibt bewusst hell, auch im Dunkelmodus des Geräts (Entscheidung 2026-12-05: alle sollen dasselbe sehen). `js/early.js` setzt `data-dark` schon vor dem ersten Zeichnen.
- **Spielfarben**: `renderGame()` setzt `<html data-game="<Spiel-ID>">` und merkt es in `soullink-game` (nicht im Testmodus), `early.js` setzt es beim nächsten Laden vorab. Je Spiel drei Tokens: `--gh1`/`--gh2` (Kopf-Verlauf, die beiden Editionen) und `--ga` (Akzent; weiße Schrift darauf muss lesbar bleiben). Nur Pokédex und Nacht nutzen sie (`--pink:var(--ga)`, `--hdr`), Pastell und Lovecraft behalten ihre Farben. Neues Spiel in `js/games.js`: auch eine Zeile `:root[data-game=…]` in `css/style.css`.
- **Wer wählen darf**: nur der Admin (Firebase-Modus) bzw. jeder im Lokal- und Artifact-Modus (`themeChoiceAllowed()`). Nur dann ist der Umschalter `#themeSeg` sichtbar. Alle anderen bekommen nach der Anmeldeprüfung immer `pokedex` (`applyThemeRole()`, aufgerufen aus `applyRole()`).
- **Gemerkt** pro Gerät in `localStorage` (`soullink-theme`), nicht in der Datenbank. Genauso die zugeklappten Bereiche (`soullink-folded`, Liste der Überschrift-IDs wie `h-run`) und die Reihenfolge der Bereiche (`soullink-order`, gleiche IDs; fehlt eine ID, kommt der Bereich an seinen Standardplatz). Ebenso Easter Eggs und Effekte: `soullink-walk` (`off` = keine Deko: Wanderer, Geister im Friedhof, Schnee), `soullink-sound` (`on` = eigene Töne per Web Audio) und `soullink-shinies` (Zähler gesehener Shinys); Shinys werden pro Seitenaufruf und Route/Spieler/Pokémon gewürfelt und nie gespeichert. Der Gebiets-Hintergrund `#biome` (feste Ebene hinter der Seite) zeigt die Landschaft der aktuellen Route (`curRoute()`): `biomeOf()` nimmt zuerst `BIOME_FIX[Region][Routenname]`, sonst Stichwörter aus `BIOME_RX`, sonst Wiese; `setBiome()` setzt `data-b`, die Silhouetten sind SVG-Masken in `css/style.css`, Farben als `--bio-*`-Tokens. Aus bei `soullink-walk` = `off`. Außerdem `soullink-side` (Bereiche in der Seitenleiste des breiten Layouts, ab 1500 px: `main.cols` mit `<aside class="side">`, Standard `SIDE_DEF` = Level-Caps, Überblick, Spieler, Team) und `soullink-compact` (`off` = keine kompakten Routen; gespielte Routen sind sonst einzeilig, `ui.open` merkt aufgeklappte nur für die Sitzung). Im Testmodus `soullink-test-folded` / `soullink-test-order` / `soullink-test-side` / `soullink-test-compact` / `soullink-test-walk` / `soullink-test-shinies` / `soullink-test-sound`. Verschiebbar sind alle `main > section` mit `.sec-h > h2[id]`; sie bleiben als Block vor „Schreibrechte“. Ein kleines Skript im `<head>` setzt ein gespeichertes `pastell`/`lovecraft` vor dem ersten Zeichnen, damit es beim Admin nicht flackert; bei allen anderen schaltet `applyThemeRole()` nach der Anmeldeprüfung auf Pokédex zurück.
- **Farben, Schriften, Formen**: nur über CSS-Variablen in `:root` (z. B. `--ink`, `--surface`, `--hdr`, `--mark`) und je Theme einen Block `:root[data-theme=…]` am Ende von `css/style.css`. Keine festen Farben in Bausteinen, neue Flächen bekommen eine Variable.
- **Sprüche**: `THEME_TXT` in `js/app.js` (Untertitel, Run-Zeile, leerer Friedhof, `grH` = Überschrift des Friedhofs, im Center „Behandlung fehlgeschlagen“), abgerufen mit `tt(key)`; `{R}` wird durch die Region des Spiels ersetzt.
- Neues Theme: Eintrag in `THEMES` und `THEME_TXT`, Knopf in `#themeSeg`, Name in der Liste in `js/early.js`, CSS-Block. Schriften im Google-Fonts-Link in `index.html` (werden nur geladen, wenn sie genutzt werden).

## Anmeldung und Rechte (nur Firebase-Modus)

Zum Ansehen und Schreiben meldet man sich mit Google an (`signInWithPopup`, Rückfall auf Redirect). Bis die Anmeldung geklärt ist und für alle ohne Freigabe zeigt die Seite nur die Willkommensseite `#gate` (`setGate()`: `load`, `out` = nicht angemeldet, `no` = Konto nicht freigeschaltet; `body.gated` blendet den Rest aus). Erst nach der Freigabe abonniert `onAuth()` die Daten (`subscribe()`); wird jemand danach abgemeldet, lädt die Seite neu. Achtung: Die Firestore-Regeln erlauben das Lesen weiterhin jedem, die Sperre ist also ein Sichtschutz der Seite, kein Schutz der Daten (siehe Backlog T-015).
- **Admin**: UID steht in `config.js` (`adminUid`) und in `firestore.rules` (`isAdmin`), beide gesetzt von `python tools/setup.py --admin`. Sieht zusätzlich Backup, Backup-Erinnerung, „Run gewonnen“ und „Schreibrechte“. Ist noch kein Admin eingetragen, zeigt die Willkommensseite angemeldeten Nutzern ihre UID und den passenden Befehl.
- **Freigeschaltet**: Google-E-Mail (kleingeschrieben, bestätigt) steht in `access/main.emails` (max. 10). Darf alles außer Backup.
- **Sonst**: Willkommensseite, kein Dashboard.

Ob jemand freigeschaltet ist, erkennt die Seite daran, dass sie `access/main` lesen darf (`onAuth()`). Die Rolle setzt `setCanWrite()` / `applyRole()`; bei Wechsel werden die Routenzeilen neu gebaut. Im Artifact- und Lokal-Modus gibt es keine Anmeldung, dort bleibt alles wie zuvor.

**`access/main`**
```
emails: [ "name@gmail.com", ... ]   // nur Admin schreibt, lesbar für Freigeschaltete
```

## Firestore-Regeln

Quelle ist `firestore.rules.template` (Platzhalter `__ADMIN_UID__` und `__READ__`: `true`, bei `privateRead: true` in `config.js` `isWriter()`); `python tools/setup.py --rules` erzeugt daraus `firestore.rules` mit der UID aus `config.js`. Die Regeln erlauben immer bis zu sechs Spieler (`p0` … `p5`, `killer` bis 5), eine andere Spieleranzahl braucht also keine neuen Regeln. `firestore.rules` prüft bei jedem Schreiben zuerst `isWriter()` (siehe oben) und dann jedes Dokument gegen dieses Datenmodell: nur bekannte Felder, Textlängen begrenzt, Status-Werte aus festen Listen, Routen-IDs `r00`–`r99` oder `c…`, `meta` nur als `main`. `meta` und `history` sind nicht löschbar, `history` ist nach dem Anlegen unveränderlich (gleiche Daten erneut schreiben ist erlaubt, damit Backups eingespielt werden können). Ein neues Feld braucht deshalb vier Schritte: Standardwert in `defMeta()` bzw. beim Anlegen der Route, `firestore.rules.template`, `python tools/setup.py --rules`, und die Regeln neu in der Firebase-Konsole veröffentlichen.

## Backups

- **Von Hand**: „Backup kopieren“ / „Als Datei speichern“ (nur Admin) setzen `meta.backupAt`.
- **Automatisch**: GitHub Action `.github/workflows/backup.yml` ruft täglich `tools/backup.py` auf. Das Skript liest `meta`, `routes`, `history` über die Firestore-REST-API (offen mit API-Key aus `config.js`, oder mit Dienstkonto: `FIREBASE_SERVICE_ACCOUNT`, JWT mit `openssl` signiert, Token mit Scope `datastore`; Dienstkonten umgehen die Regeln), schreibt im Exportformat von `exportData()` (`app`, `version`, `exportedAt`, `meta`, `routes`, `history`, zusätzlich `source: "auto"`) nach `backups/latest.json` und `backups/JJJJ-MM-TT.json` und nur, wenn sich der Inhalt geändert hat. Leere Routen brechen ab, damit kein leeres Backup das letzte gute ersetzt.
- **Daten nicht öffentlich** (`privateRead: true`, `python tools/setup.py --private on`): Lesen nur `isWriter()`. Das Backup läuft dann im privaten Repo mit `tools/private-backup.yml` (holt `tools/backup.py` und `config.js` aus `APP_REPO`, schreibt nach `BACKUP_DIR=backups`); die Action im Repo der Seite beendet sich ohne Fehler. Mit Dienstkonto setzt `backup.py` nach jedem Lauf `meta.autoBackupAt` (PATCH mit `updateMask`), der Vergleich ignoriert dieses Feld.
- **Erinnerung**: `renderBk()` nimmt `meta.autoBackupAt`, sonst lädt es `config.js autoBackupUrl` (raw.githubusercontent.com, unabhängig vom Pages-Build) und zeigt den Hinweis nur, wenn das jüngere der beiden Backups mindestens 7 Tage alt ist (`BK_DAYS`) und die aktuellen Daten vom automatischen Backup abweichen (`autoBkCurrent()`, Vergleich per `canon()` ohne `backupAt` und `autoBackupAt`).

## Zählung

Angezeigter Gesamtstand = `tally` (Basis) + Live-Werte des aktuellen Runs:
- Run +1 für jeden markierten Run-Ender, wenn der Status „Verloren“ ist
- Death +1 je toter Route, bei der der Spieler unter „Tod bei“ markiert ist
- Encounter +1 je toter Route, bei der der Spieler „Encounter getötet von“ ist, und je verpasster Route, bei der der Spieler ∅ hat (mehrere Spieler möglich)

Manuelles Ändern schreibt `tally = gewünschter Wert − Live-Wert`. „▶ Run N starten“ addiert die Live-Werte in `tally`, legt `history` an und leert Routen und Caps.

## Sicherheit (Content-Security-Policy)

`js/early.js` setzt vor allen anderen Skripten eine CSP als `<meta>`: Skripte nur von der eigenen Seite, `www.gstatic.com` (Firebase) und `apis.google.com` (Google-Anmeldung); Verbindungen nur zu Firebase (`*.googleapis.com`), `raw.githubusercontent.com` (Sprites) und dem Ursprung von `autoBackupUrl`; Frames nur für die Anmeldung (`authDomain`). Inline-Skripte sind damit gesperrt, deshalb steht der Theme-Schnipsel in `early.js`. Styles erlauben `unsafe-inline` (Balkenbreiten als `style`-Attribut). Nicht gesetzt als claude.ai-Artifact (Host enthält „claude“) und bei `file://`. Wer eine neue externe Quelle einbaut, muss sie dort ergänzen, sonst blockiert der Browser sie (Fehler in der Konsole).

## Oberfläche: moderne Browser-Mittel

- **Container Queries**: Jeder Bereich (`main section`) ist ein Container. Raster wie Überblick, Spieler, Team, Run-Kasten und Routenzeilen richten sich nach der Breite ihres Bereichs (`@container`), nicht nach dem Fenster. So passen sie in die Seitenleiste wie in die Hauptspalte, ohne eigene `.side`-Regeln.
- **Weiche Übergänge**: `vt(fn, els)` in `util.js` nutzt die View Transitions API. Benannte Elemente (aufgeklappte Route und die Zeilen im Blick, beim Verschieben und Klappen die Bereiche unter 2,5 Bildschirmhöhen) gleiten an ihren Platz, der Rest springt. Ohne Unterstützung, bei „Bewegung reduzieren“ und im Testmodus (außer mit `&vt=1`) passiert alles sofort.
- **color-mix()**: Die Gebietsfarben des Hintergrunds werden mit `--paper` des Themes gemischt.
- **Befehlsleiste** (`palette.js`): `<dialog>` mit `showModal()` (Top-Layer, Esc, Fokus bleibt drin). Einträge: aktuelle Route, jede Route, „Tod: Route · Spieler“ für jedes lebende Pokémon (klickt den ✕-Knopf der Zelle, also gleiche Logik samt Rückgängig), Bereiche, Suche, Schwächen-Karte, Ansicht, Kompakt, Deko, Töne. Suche über `norm()` wie die Pokémon-Suche, alle Wörter müssen passen.
- **Diagramme der Auswertung** (`stats.js`): Verlauf (Säule je Run, Höhe = Orden, Farbe = Ergebnis, Punkt = tote Links), „Gegen die Wand gefahren“ (`enders` je Spieler), Todesursachen (`deadLinks[].cause`), Ergebnisse als Ring (`conic-gradient`). Nur HTML und CSS; Werte gehen per `style.setProperty("--h", …)` an die Bausteine.

## Klicktest

`tests/smoke.html` lädt `index.html?test=1` in einem iframe. Mit `?test=1` setzt `app.js` `TEST`: immer Lokal-Modus mit eigenem Speicherschlüssel `soullink-test-data`, nie Firebase oder Artifact, die echten Daten bleiben unberührt (auch auf GitHub Pages). Die Testseite legt die Standard-Routen an und prüft Fangen (Sprite, Typ), Team, Dupe, Tod, Verpasst, Schwächen-Karte, Level ±, Enter-Navigation, kompakte Routen, Befehlsleiste, Beispieldaten, Rückgängig, Run-Status-Schalter, breites Layout und „Neuer Run“ samt Auswertung und Diagrammen. `tools/test.py` startet einen lokalen Server und einen Browser ohne Fenster (Chrome, Chromium, Edge oder Brave, sonst Umgebungsvariable `CHROME`), öffnet die Testseite mit `?report=1`; die Seite schickt ihr Ergebnis per POST an `/__result`. `.github/workflows/test.yml` führt Syntax-Prüfung und Klicktest bei jedem Push auf `main` mit Änderungen an Seite, Design oder Logik aus.

## Versionen und Browser-Cache

GitHub Pages schickt `Cache-Control: max-age=600`. Damit ein Browser nach einem Deploy keine neue `index.html` mit alten Modulen kombiniert, tragen CSS und Skripte in `index.html` `?v=<Version>`, ebenso jede `import`-Zeile der Module (gleiche URL = gleiches Modul, deshalb überall dieselbe Version), `<html>` trägt `data-v`, und `js/state.js` hat `APP_V`. Weichen `data-v` und `APP_V` ab, lädt `state.js` die Seite einmal neu und bricht das Laden der Module ab (Merker in `sessionStorage`). Alle Stellen setzt `python tools/bump.py`. Fehlt `data-v` (z. B. als Artifact), passiert nichts.

## Schreiben

`patchRoute()` und `patchMeta()` sammeln Änderungen und schreiben nach 450 ms als Teil-Update (Merge). `patchRoute()` entfernt vorher leere Teilobjekte (`prune()`): Firestore `set(…,{merge:true})` behandelt ein leeres Objekt als Wert und ersetzt damit das ganze Feld, `cells:{}` würde alle Pokémon und Haken der Route löschen. Der lokale Speicher mischt genauso (`fsMerge()`), damit der Klicktest das sieht. Eingehende Snapshots werden immer übernommen; darüber legt die Seite die eigenen Änderungen, die gerade gespeichert werden (`inflight`, `metaInflight`) oder noch warten (`pend`, `metaPend`), damit Eingaben nicht überschrieben werden und Änderungen der anderen trotzdem ankommen. Gleichzeitiges Bearbeiten verschiedener Felder durch mehrere Spieler funktioniert; beim selben Feld gewinnt der letzte. Im Artifact-Modus liest `merge()` das Dokument, mischt tief und schreibt es ganz (dort ersetzt `update()` verschachtelte Felder).

## Pokémon-Suche

`search()` normalisiert Umlaute und Sonderzeichen und bewertet: exakter Treffer, Präfix, Teilstring, lautähnliche Schreibweise (ph/f, ck/k, z/s …), dann Tippfehler per Damerau-Levenshtein. Gen-5-Pokémon bekommen einen kleinen Bonus. Zahlen suchen nach Dex-Nummer.
