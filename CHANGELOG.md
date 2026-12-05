# Changelog

## 2026-12-05 (Designs)

### Hinzugefügt
- Nacht-Design: Pokédex in dunkel, wählbar im Design-Umschalter (nur Admin). Pokédex selbst bleibt hell, auch wenn das Gerät im Dunkelmodus ist.
- Design Game Boy: vier Grüntöne wie der alte Bildschirm, Pixelschrift, Punktraster; Sprites und Typen werden grün eingefärbt.
- Design Pokémon-Center: Weiß, Rot und Rosa mit Kreuzen im Hintergrund, eigene Sprüche; der Friedhof heißt dort „Behandlung fehlgeschlagen“.
- Spielfarben: Kopf und Akzentfarbe im Pokédex-Design richten sich nach dem gewählten Spiel (Schwarz/Weiß schwarz mit blauem Akzent, Rot/Blau rot-blau, Gelb gelb, Karmesin/Purpur rot-lila usw.).

## 2026-12-05 (Modernisierung)

### Hinzugefügt
- Befehlsleiste: Strg+K (oder Knopf „Befehle“) öffnet eine Suche über Routen, Bereiche und Befehle. „tod route 6“ trägt direkt einen Tod ein (mit Rückgängig), „friedhof“ springt zum Bereich, dazu Kompakt, Deko, Töne und die Ansicht.
- Auswertung mit Diagrammen: Verlauf aller Runs (Orden je Run, Farbe nach Ergebnis, Punkt für tote Links), „Gegen die Wand gefahren“ je Spieler, Todesursachen und Ergebnisse als Ring.
- Weiche Übergänge beim Auf- und Zuklappen von Routen, beim Klappen und Verschieben von Bereichen (View Transitions; aus bei „Bewegung reduzieren“).
- Content-Security-Policy: Die Seite lädt Skripte nur von sich selbst, Firebase und der Google-Anmeldung.
- Beispieldaten zum Ausprobieren: `?test=1&demo=1` zeigt einen laufenden Run mit Team, Friedhof und drei früheren Runs. Speichert nichts, Neuladen fängt frisch an.

### Geändert
- `js/app.js` ist in ES-Module aufgeteilt (Kern, Zustand, Helfer, Suche, Speicher, Animationen, Schwächen-Karte, Auswertung, Layout, Easter Eggs, Befehlsleiste), weiterhin ohne Build.
- Firebase läuft mit dem aktuellen modularen SDK (13.4) statt der alten compat-Fassung.
- Bereiche richten sich nach ihrer eigenen Breite (Container Queries), nicht nach dem Fenster; die Gebietsfarben werden mit der Papierfarbe des Designs gemischt (color-mix).

## 2026-12-05

### Hinzugefügt
- „Wartet auf …“: Bei halb eingetragenen Routen steht, wer noch fehlt.
- Entwickeln: Knopf ⇧ neben einem lebenden Pokémon trägt die nächste Stufe ein (bei mehreren, z. B. Evoli, zur Auswahl). Das Bild blitzt auf, ein Hinweis erscheint, auch auf den anderen Geräten.
- Level im Team: Pro Team-Pokémon ein Level; liegt es über dem nächsten Level-Cap, warnt die Team-Leiste. **Neue Firestore-Regeln nötig** (Feld `lv` in den Zellen), siehe `firestore.rules`.
- Todes-Animation: Stirbt ein Link, kippen die Bilder um, ein Grabstein fällt auf die Route, und die neue Zeile im Friedhof leuchtet auf.
- Orden-Animation: Beim Abhaken eines Level-Caps dreht sich ein Orden auf den Haken, mit Hinweis („Orden erhalten: … (3/8)“).
- Töne: eigene, im Browser erzeugte Klänge für Fang, Entwicklung, Orden, Tod, Shiny, Kerze und Meilensteine. Standardmäßig aus, Knopf „Töne an“ unten (pro Gerät).
- Easter Eggs: Schnee im Dezember und Mützen auf den Wanderern, Geister-Wanderer ab 24. Oktober, Konfetti am Pokémon Day (27. Februar), Geister toter Pokémon im Friedhof, Kerze mit F (oder Doppelklick auf ein Grab), zehnmal den Pokéball im Kopf antippen (wie der Konami-Code, auch am Handy), Meilensteine (jeder 100. Tod, Run 50, 100, …, erster Sieg ohne Tod).

- Breite Bildschirme (ab 1500 px): Die Seite nutzt die ganze Breite. Level-Caps, Überblick, Spieler und Team stehen rechts in einer mitlaufenden Seitenleiste, Routen und der Rest links. Über die Griffe ⠿ lassen sich Bereiche zwischen den Spalten verschieben (pro Gerät gemerkt).
- Kompakte Routen: Fertig gespielte Routen schrumpfen auf eine Zeile (Nummer, Ort, Bilder, Namen, Team-Stern). Ein Klick irgendwo auf die Zeile klappt sie auf (Cursor steht dann im Feld des angeklickten Spielers, z. B. um einen Tod einzutragen), ein Klick auf eine freie Stelle der aufgeklappten Route (oder „▴ Zuklappen“) macht sie wieder schmal. Knopf „Kompakt“ in der Werkzeugleiste schaltet das ab (pro Gerät).
- Gebiets-Hintergrund: Hinter der Seite liegt die Landschaft der aktuellen Route, also dort, wo als Nächstes gefangen wird (Wiese, Wald, Höhle mit Tropfsteinen, Wasser, Wüste mit Kakteen, Stadt, Ruinen, Schnee, Sumpf, Vulkan, Berge). Das Gebiet ergibt sich aus dem Routennamen, bekannte Routen (z. B. Route 4 = Wüste in Einall) sind fest zugeordnet. Eigene, einfache Formen, keine Spielgrafik; aus mit „Deko aus“.
- Aktuelle Route: Die erste noch offene Route ist umrandet; „⤵ Aktuelle Route“ springt hin und setzt den Cursor ins erste leere Feld. Beim Öffnen springt die Seite einmal dorthin.
- Eintragen mit Enter: Enter übernimmt den Vorschlag und springt zum nächsten Spieler, nach dem letzten zur nächsten Route. Enter im Spitznamen springt zum ersten Pokémon.
- Rückgängig: Nach einem Tod (oder Verpasst/Wiederbeleben) bietet der Hinweis 8 Sekunden lang „Rückgängig“ an.
- Level im Team mit − und + (oder Pfeil hoch/runter) und Abstand zum nächsten Cap („4 bis Cap“, „= Cap“, „+3 über Cap“).
- Taste / springt in die Suche.
- Speicherfehler fallen auf: Lehnt Firestore ab oder bricht die Verbindung, erscheint ein Hinweis (bei abgelehnten Rechten mit dem Tipp, die Firestore-Regeln neu zu veröffentlichen), die Statusanzeige bleibt auf Warnung, bis wieder etwas gespeichert ist.

### Geändert
- Run-Kasten links neu: ein Schalter „Läuft / Verloren / Gewonnen“ statt verstreuter Knöpfe („Run verloren“, „Doch nicht verloren“ …). Bei „Verloren“ erscheinen direkt darunter Schuldige, Ort und Ursache, darunter „▶ Run N starten“ (zweimal tippen). „Gewonnen“ sieht nur der Admin bzw. der Lokal-Modus.
- Neuer Run setzt erst zurück, wenn der Verlauf gespeichert ist; schlägt das fehl, bleibt alles stehen. Doppeltes Tippen legt keinen zweiten Verlaufseintrag an.
- Hinweis „gleicher Primärtyp im Team“ entfernt (spielt nach euren Regeln keine Rolle); die Team-Leiste warnt nur noch bei Level über dem Cap.
- Der Knopf „Wanderer aus“ heißt jetzt „Deko aus“ und schaltet auch Schnee und Geister ab.

## 2026-12-04

### Hinzugefügt
- Fang-Animation: Sobald alle Spieler ihr Pokémon einer Route eingetragen haben (Link komplett lebendig), taucht über der Route ein Pokéball auf, wackelt dreimal und rastet mit Sternen und „Gefangen!“ ein; danach kommen die eingetragenen Pokémon heraus und fliegen in ihre Bilder. Die Bilder neben den Namen erscheinen erst nach dem Fang, solange eine Route offen oder teilweise eingetragen ist, bleiben sie leer (auch beim Tippen des letzten Namens; der Ball kommt, sobald eine Sekunde lang nicht mehr an den Namen getippt wurde, damit auch das zuletzt eingetragene Pokémon mit rausfliegt) (Lovecraft: „Gebunden …“). Erscheint auf allen Geräten, nicht beim ersten Laden, nicht beim Wiederbeleben, nicht bei „Bewegung reduzieren“.
- Wanderer: Pokémon aus dem Team (ohne Team aus lebenden Links) laufen ab und zu als animierte Schwarz/Weiß-Sprites am unteren Rand durchs Bild. Klick hält eines an und zeigt Spitzname, Pokémon, Spieler und Route. Knopf „Wanderer aus“ unten auf der Seite (pro Gerät); bei „Bewegung reduzieren“ läuft nichts.
- Shiny-Chance: Jedes angezeigte Pokémon ist wie in Gen 5 mit 1 zu 8192 schillernd, mit Glanz und Hinweis „Shiny gesichtet!“. Das Gerät zählt mit.
- Konami-Code (↑↑↓↓←→←→BA): eine Minute lang ist jedes Pokémon shiny, und eines läuft sofort los.

### Behoben
- Tod eintragen (✕ oder „Tod bei“) setzt nicht mehr automatisch „Encounter getötet von“. Encounter zählt nur noch, wenn er im Auswahlfeld gewählt wird.

## 2026-12-01

### Behoben
- Spitzname löschte die Pokémon der Route: Beim Tippen eines Spitznamens wurde oft ein leeres `cells:{}` mitgeschrieben, und Firestore ersetzte damit alle Pokémon und Haken der Route. Die Haken setzte der nächste Buchstabe wieder, die Pokémon blieben weg. Leere Teilobjekte werden jetzt nicht mehr geschrieben; der Klicktest prüft das.
- Gleichzeitiges Eintragen: Änderungen der anderen an einer Route, die man selbst gerade bearbeitet, wurden verworfen und erst beim nächsten fremden Speichern sichtbar (z. B. fehlte ein gesetzter Haken). Sie werden jetzt sofort übernommen, die eigene laufende Eingabe bleibt erhalten.
- Backup-Action im Repo der Seite schlug bei „Daten nicht öffentlich“ jeden Tag fehl, weil sie den gelöschten Ordner `backups/` committen wollte. Sie beendet sich jetzt ohne Fehler.
- GitHub Actions nutzen `actions/checkout@v5` (Node 24) statt v4.

## 2026-11-27

### Hinzugefügt
- Bereiche verschieben: Griff ⠿ neben der Überschrift ziehen (Maus oder Finger), eine Linie zeigt das Ziel, verschoben wird beim Loslassen. Oder Griff anklicken und Pfeil hoch/runter. „Bereiche wieder in die Standard-Reihenfolge“ unten auf der Seite setzt zurück. Jedes Gerät merkt sich die Reihenfolge für sich.
- Bereiche ein- und ausklappen: Klick auf eine Überschrift (Run, Level-Caps, Schwächen, Überblick, Spieler, Team, Routen, Friedhof, Auswertung) klappt den Bereich zu, die Kopfzeile bleibt stehen. Jedes Gerät merkt sich das für sich.
- Sonne/Mond und Ultrasonne/Ultramond: Die Totem-Prüfungen stehen jetzt als Level-Caps zwischen den Inselkönigen. Schwert/Schild: Champ-Cup-Finale (Level 55) vor Delion.
- Daten nicht öffentlich (optional, `python tools/setup.py --private on`): Firestore lässt nur noch Admin und Freigeschaltete lesen. Das tägliche Backup läuft dann in einem privaten Repo (`tools/private-backup.yml`) mit einem Firebase-Dienstkonto und meldet sich über `meta.autoBackupAt` bei der Backup-Erinnerung. Anleitung in `docs/INSTALLATION.md`.
- Klicktest: `python tools/test.py` klickt Fangen, Team, Dupe, Tod, Verpasst, Schwächen-Karte und „Neuer Run“ in einem Browser ohne Fenster durch, auch als GitHub Action nach jedem Push. Die Seite läuft dafür im Testmodus (`index.html?test=1`) mit eigenem Speicher, nie gegen Firebase.

### Geändert
- Level-Caps mit Serebii abgeglichen. Korrigiert: Sonne/Mond (Hapu 48, Top Vier 55), Ultrasonne/Ultramond (Nanu 44, Hapu 54, Top Vier 57, Tali 60), Let's Go (Erika 34, Trace 57), Strahlender Diamant/Leuchtende Perle (Adam 39), Karmesin/Purpur (Top Vier 61). Gilt für neue Runs bzw. den nächsten Spielwechsel; schon geänderte Level auf der Seite bleiben.

## 2026-11-26

### Hinzugefügt
- Auswertung: Filter nach Spiel (erscheint, sobald Runs aus mehr als einem Spiel da sind), neuer Kasten „Verpasst gesamt“ pro Spieler und „Gestoppt vor“: an welchem Level-Cap die verlorenen Runs geendet haben. Gespeicherte Runs merken sich ab jetzt, wer wie oft nicht gefangen hat.
- Team: Lebende Links lassen sich mit „☆ Ins Team“ markieren (höchstens sechs). Eine Leiste über den Routen zeigt das Team mit Sprites und Typen je Spieler und warnt, wenn ein Spieler zwei Team-Pokémon mit gleichem Primärtyp hat. Stirbt ein Link, fällt er aus dem Team; ein neuer Run leert es.
- Routen zeigen neben dem eingetragenen Pokémon sein Sprite und seine Typen (passend zur Generation des Spiels).
- Dupe-Hinweis: Fängt ein Spieler ein Pokémon, dessen Entwicklungsreihe er in einer früheren Route schon gefangen hat, steht „⚠ Dupe“ in der Zelle. Gesperrt wird nichts.
- Schwächen-Karte (unter den Level-Caps): Gegner-Pokémon suchen (auch Regionalformen wie Alola-Vulpix) oder ein bis zwei Typen antippen. Zeigt, welche Angriffstypen 4×, 2×, ½×, ¼× oder gar nicht wirken, was der Gegner hart trifft und welche Typen alles aushalten. „Euer Team“ bewertet jedes lebende Pokémon des Runs (trifft / kassiert) und markiert den besten Konter je Spieler. Die ganze Typentabelle lässt sich aufklappen. Alles richtet sich nach der Generation des gewählten Spiels (Gen 1 ohne Unlicht/Stahl, bis Gen 5 ohne Fee, alte Typen wie Piepi als Normal). Nichts wird gespeichert, auch ohne Schreibrecht nutzbar.

### Geändert
- Firestore-Regeln erlauben `routes/<id>.team` (neu veröffentlichen).

## 2026-11-17

### Hinzugefügt
- Spiele-Schalter für den Admin (im Run-Kasten): alle Hauptspiele von Rot/Blau bis Karmesin/Purpur samt Remakes und Let's Go, je mit Standard-Routen, Level-Caps und Region im Untertitel. Der Wechsel gilt sofort, solange im Run nichts eingetragen ist, sonst ab „Neuer Run starten“. Laufende Runs bleiben unberührt, die Auswertung zeigt das Spiel pro Run.
- Pokémon-Suche kennt alle 1025 deutschen Namen und schlägt nur Pokémon des gewählten Spiels vor; das Feuerwerk zeigt auch Pokémon ab Gen 6.

### Geändert
- Firestore-Regeln erlauben `meta.game`, `meta.nextGame` und `history.game` (neu veröffentlichen).

## 2026-11-16

### Hinzugefügt
- Spieleranzahl 2 bis 6 (`playerCount` in `config.js`): Routenzellen, Spielerkarten, Zähler, Tabellen, Run-Ender, Farben und Firestore-Regeln passen sich an.
- Einrichtung für andere Gruppen: `tools/setup.py` (schreibt `config.js`, erzeugt `firestore.rules` aus `firestore.rules.template`, setzt Admin-UID und Spieleranzahl, leert alte Backups) und Anleitung `docs/INSTALLATION.md`. Ohne eingetragenen Admin zeigt die Willkommensseite die eigene UID samt Befehl.
- Öffentliche Vorlage ohne Daten und Verlauf: github.com/WeissiEfficiency/soul-link-dashboard (Template-Repo, Anleitung verweist darauf).
- Anonymisiert: keine Spielernamen, UIDs oder Projektdaten mehr in Code und Doku (nur noch in `config.js` und den Backups dieser Installation). Ohne Namen zeigt die Seite „Spieler 1“ usw.
- Sieges-Feuerwerk zeigt die überlebenden Pokémon als Pixel-Explosion (Schwarz/Weiß-Sprites, je Spieler bis zu zwei), Pikachu nur noch als Ersatz.
- Willkommensseite: Im Firebase-Modus sehen nur der Admin und die unter „Schreibrechte“ eingetragenen Google-Konten das Dashboard, alle anderen eine Willkommensseite mit Anmeldeknopf. Daten werden erst nach der Freigabe geladen.
- Sieges-Feuerwerk länger und größer, mit einem Pokéball und einem Pikachu als Pixel-Explosion.
- Run-Status ohne Umschalter: Knopf „Run verloren“ (mit „Doch nicht verloren“), „Gewonnen“ automatisch, sobald jede Route gespielt ist, oder per Knopf „Run gewonnen“ (nur Admin), mit kleinem Feuerwerk. „Neuer Run starten“ erscheint erst, wenn der Run verloren oder gewonnen ist.
- Nicht gefangen (∅) zählt wie ein Tod: Die verbundenen Pokémon sterben mit, der Link steht im Friedhof, und jeder, der nicht gefangen hat, bekommt einen Encounter.
- Routen erscheinen nacheinander: Sichtbar sind die bisher bearbeiteten Routen und die nächste offene. Sobald dort ein Spitzname, ein Pokémon oder ein Zustand eingetragen ist, kommt die nächste dazu. „Alle Routen zeigen“ und „Route hinzufügen“ stehen jetzt unter der Liste; Filter und Suche zeigen weiter alle passenden Routen.
- Designs: Pokédex (Rot/Weiß, Pixelschrift, Textboxen, KP-Balken) ist Standard für alle. Der Admin kann oben rechts zusätzlich Pastell (bisheriges Design) oder Lovecraft (Tiefsee-Nacht, Pergament, alte Druckschrift, blinzelndes Auge) wählen; die Wahl merkt sich sein Gerät.

### Behoben
- Seite lud nach einem Deploy manchmal nicht richtig, weil der Browser neue und alte Dateien mischte (GitHub Pages speichert 10 Minuten zwischen). CSS und Skripte haben jetzt eine Versionsnummer, und passt sie nicht zur Seite, lädt die Seite einmal neu (`tools/bump.py`).
- Pokédex-Design: Schrift Tiny5 statt Pixelify Sans, die 5 und das kleine e waren kaum lesbar (ohne künstliches Fett, damit die Pixel scharf bleiben).
- Handy: Der Run-Kasten war rechts abgeschnitten („Neuer Run starten“, „Gewonnen“).
- Automatisches Backup: GitHub Action sichert täglich mit `tools/backup.py` nach `backups/` (nur bei Änderungen). Die Backup-Erinnerung berücksichtigt das automatische Backup.
- Google-Anmeldung: Schreiben nur noch für den Admin und freigeschaltete Google-E-Mails, ohne Anmeldung nur lesen. Backup und neuer Bereich „Schreibrechte“ nur für den Admin.
- Backup-Erinnerung: Hinweis oben auf der Seite, wenn die letzte Sicherung fehlt oder älter als 7 Tage ist; Datum der letzten Sicherung im Backup-Bereich (neues Feld `meta.backupAt`).
- Strengere Firestore-Regeln: nur bekannte Felder und begrenzte Textlängen, Run-Daten und Run-Verlauf nicht löschbar.
- Repo angelegt, Seite aufgeteilt in `index.html`, `css/style.css`, `js/app.js`, `js/pokemon.js`.
- Speicherung in Firebase Firestore für GitHub Pages (ohne Account für Mitspieler), lokaler Modus als Rückfall.
- Pokémon-Suche über alle 649 deutschen Namen, tippfehlertolerant und per Dex-Nummer.
- Level-Caps aller Arenaleiter, Top Vier, N und G-Cis mit änderbaren Werten; aktueller Cap im Run-Bereich.
- Auswertung: Gesamtstand pro Spieler, Run-Verlauf, häufigste Run-Enden, gefährlichste Routen.
- Backup kopieren, als Datei speichern und einspielen.
- GitHub Pages aktiviert (Branch `main`, Ordner `/`).
- Firebase-Projekt angelegt (Firestore in Frankfurt, Regeln gesetzt), Werte in `config.js` eingetragen.

### Geändert
- Ein Spitzname pro Route statt pro Spieler; Pokémon pro Spieler ist optional. Alte Einträge werden übernommen.

## Vor dem Repo (claude.ai-Artifact)

- Dashboard mit Routen, Fängen, Toden, Friedhof, Gesamtliste, Run-Zähler (Run, Death, Encounter) und Pastell-Design.
