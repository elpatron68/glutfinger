# Glutfinger

*Der 10-Finger-Trainer aus der Schmiede*

[English](README.md) · **Deutsch**

Gamifizierter 10-Finger-Trainer für deutsche ISO-Tastaturen, läuft auf Linux, Windows und macOS (Electron). Auf Wunsch leuchtet auf einer ANVIL Native 75 MX die nächste Taste in der Farbe des zuständigen Fingers.

> Glutfinger ist ein unabhängiges Hobbyprojekt und steht in keiner Verbindung zu ANVIL. Bis v0.1.1 hieß es „ANVIL Trainer“.

## Starten

```bash
npm install
npm start
```

## Pakete bauen

```bash
npm run dist:linux   # AppImage + .deb
npm run dist:win     # Installer + portable .exe (am besten unter Windows bauen)
npm run dist:mac     # .dmg (nur unter macOS)
```

## Features

- **15 Lektionen** von der Grundreihe bis zu ganzen Sätzen; neue Tasten werden schrittweise freigeschaltet
- **Fingerfarben & Live-Hinweis**: Die nächste Taste leuchtet in der Farbe des zuständigen Fingers, inklusive der richtigen Shift-Seite
- **Sterne, XP, Ränge** (Lehrling → Legende der Esse), Combos, Tagesziel, Streak, 15 Achievements
- **Punkte & Highscores**: 10 Punkte pro Treffer × Combo-Faktor (bis ×3), −20 pro Fehler, am Ende × Tempofaktor (WPM/25, 0,5–3). Jede Lektion, jede Code-Stufe, das Schwachstellen-Training und eigene Texte haben eine eigene Top-10-Liste (Übersicht in der Statistik)
- **Geist-Gegner**: Deine schnellste Runde läuft als gestrichelter Rahmen im Text mit, im HUD steht der Vorsprung in Zeichen (abschaltbar in den Einstellungen)
- **Bosskämpfe**: Nach jedem Block von drei Lektionen wartet ein Boss (Schlackegolem bis Eiserner Meister). Jedes richtige Zeichen trifft ihn, jeder Tippfehler kostet dich Lebenspunkte. Ist das markierte Wort fertig, bevor sein Angriffsbalken voll ist, parierst du und konterst. Unter halber Lebensenergie wird er wütend und schneller
- **Funkenregen**: Arcade-Modus, bei dem fallende Wörter abgetippt werden
- **Schwachstellen-Training**: Übungstexte, die sich nach deinen Fehler- und Zeitdaten pro Taste richten
- **Statistik**: WPM-Verlauf und Fehler-Heatmap auf der Tastatur
- **Fortschritt pro Taste**: Fehlerquote und Zeit pro Anschlag im Tagesverlauf (Taste in der Statistik anklicken)
- **Code-Schmiede**: 5 Stufen Programmier-Sonderzeichen – Klammern, Operatoren, Strings, AltGr-Zeichen (`@ \ | ~ { } [ ]`)
- **Eigene Texte**: Text einfügen oder `.txt` laden; wird in Abschnitten getippt, Fortschritt wird gemerkt
- **Deutsch/Englisch**: Die Oberfläche gibt es auf Deutsch und Englisch. Beim ersten Start richtet sie sich nach der Systemsprache, umschalten lässt sie sich in den Einstellungen. Auf Englisch kommen auch die Übungswörter und -sätze aus einer englischen Liste; das Tastaturlayout bleibt ISO-DE

## LEDs der echten Tastatur

Die nächste Taste leuchtet auf der ANVIL Native 75 MX in der Farbe des zuständigen Fingers, bei einem Fehler blinkt sie kurz rot.
Beim Ausschalten der LED-Ausgabe oder Schließen der App kommt die ursprüngliche Beleuchtung zurück.

**Einrichten:** Einstellungen → „Tastatur verbinden“ → „LED-Ausgabe an Tastatur senden“ einschalten.
Danach verbindet sich die App bei jedem Start selbst und schaltet die Ausgabe wieder ein.

**Technik** (`src/led.js`): Die App beschreibt nur „welche Taste in welcher Farbe“, Treiber setzen das um –
`VirtualDriver` für die Bildschirmtastatur, `HidDriver` für die echte Tastatur.
Das Protokoll stammt aus einem Mitschnitt von ANVIL Forge (`tools/forge-mitschnitt.js`):

- Raw HID: VID `0x7470`, PID `0x0002`, Usage-Page `0xFF60`, Usage `0x61`, Report-ID 0, 32 Byte, Antwort auf jede Anfrage
- `07 00 02 <LED> <R> <G> <B>` setzt die Farbe einer Taste, `08 00 02 <LED>` liest sie
- `07 00 03 <LED> <Helligkeit>` setzt die Helligkeit einer einzelnen Taste (Forge: `ff`)
- `07 00 01 01` schaltet die Tastenfarben ein. `09 00` / `09 03` schreibt in den Dauerspeicher, das macht die App nie
- Die LED-Nummern (85 LEDs) stehen in `LED_ORDER`. Prüfen lassen sie sich mit „Lauflicht (alle Tasten)“

Die Diagnose-Buttons in den Einstellungen (Kanal prüfen, Tastentest, Zuordnung prüfen, Lauflicht, Status) bleiben für die Fehlersuche erhalten.

## CI/CD

- **CI** (`.github/workflows/ci.yml`): Bei jedem Push und Pull Request auf `main` werden die Abhängigkeiten installiert und alle Skripte auf Syntaxfehler geprüft.
- **Release** (`.github/workflows/release.yml`): Ein Tag `v*` baut die App für Windows (Installer + portable), Linux (AppImage + deb) und macOS (dmg, Intel + Apple Silicon)
  und legt ein GitHub-Release mit allen Dateien an. Die Version kommt aus dem Tag, Tags mit Bindestrich (z. B. `v0.2.0-beta.1`) werden Vorabversionen.

```bash
git tag v0.1.0
git push origin v0.1.0
```

Die Builds sind nicht signiert: Windows zeigt beim ersten Start eine SmartScreen-Warnung, macOS verlangt „Rechtsklick → Öffnen“.

### Changelog

Alle Änderungen pro Version stehen in [CHANGELOG.md](CHANGELOG.md). Bei jedem Tag `v*` schreibt der Release-Workflow den Abschnitt der neuen Version
automatisch aus den Commit-Nachrichten seit dem letzten Tag fort (`tools/changelog.mjs`), committet ihn auf `main` und verwendet ihn als Text des GitHub-Release.

- Übernommen wird jeweils die erste Zeile der Commit-Nachricht.
- Commits, deren erste Zeile mit „CHANGELOG“ beginnt oder „[skip changelog]“ enthält, werden ausgelassen.
- Lokal baut `node tools/changelog.mjs --all` die Datei aus allen vorhandenen Tags neu auf.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
