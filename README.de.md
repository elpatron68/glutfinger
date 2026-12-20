# Glutfinger

*Der 10-Finger-Trainer aus der Schmiede*

[![Aktuelles Release](https://img.shields.io/github/v/release/elpatron68/glutfinger?label=release)](https://github.com/elpatron68/glutfinger/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/elpatron68/glutfinger/total)](https://github.com/elpatron68/glutfinger/releases)
[![CI](https://github.com/elpatron68/glutfinger/actions/workflows/ci.yml/badge.svg)](https://github.com/elpatron68/glutfinger/actions/workflows/ci.yml)
[![Release-Build](https://github.com/elpatron68/glutfinger/actions/workflows/release.yml/badge.svg)](https://github.com/elpatron68/glutfinger/actions/workflows/release.yml)
[![Plattformen](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-informational)](#installation)
[![Electron](https://img.shields.io/github/package-json/dependency-version/elpatron68/glutfinger/dev/electron)](https://www.electronjs.org/)
[![Layout](https://img.shields.io/badge/layouts-DE%20%7C%20CH%20%7C%20US%20%7C%20UK%20%7C%20Colemak%20%7C%20Dvorak-orange)](#features)
[![Sprache](https://img.shields.io/badge/language-DE%20%7C%20EN-blue)](README.md)
[![Lizenz: MIT](https://img.shields.io/github/license/elpatron68/glutfinger)](LICENSE)

[English](README.md) · **Deutsch**

Gamifizierter 10-Finger-Trainer für Deutsch, Schweizerdeutsch, US, UK, Colemak und Dvorak (ISO- und ANSI-Tastaturen), läuft auf Linux, Windows und macOS (Electron). Auf Wunsch leuchtet auf einer ANVIL Native 75 MX die nächste Taste in der Farbe des zuständigen Fingers.

> Glutfinger ist ein unabhängiges Hobbyprojekt und steht in keiner Verbindung zu ANVIL. Bis v0.1.1 hieß es „ANVIL Trainer“.

![Startseite von Glutfinger mit der Bildschirmtastatur in Fingerfarben](docs/screenshots/de-home.png)

## Features

- **15 Lektionen** von der Grundreihe bis zu ganzen Sätzen; neue Tasten werden schrittweise freigeschaltet
- **Fingerfarben & Live-Hinweis**: Die nächste Taste leuchtet in der Farbe des zuständigen Fingers, inklusive der richtigen Shift-Seite
- **Sterne, XP, Ränge** (Lehrling → Legende der Esse), Combos, Tagesziel, Streak, 18 Achievements
- **Punkte & Highscores**: 10 Punkte pro Treffer × Combo-Faktor (bis ×3), −20 pro Fehler, am Ende × Tempofaktor (WPM/25, 0,5–3). Jede Lektion, jede Code-Stufe, das Schwachstellen-Training und eigene Texte haben eine eigene Top-10-Liste (Übersicht in der Statistik)
- **Geist-Gegner**: Deine schnellste Runde läuft als gestrichelter Rahmen im Text mit, im HUD steht der Vorsprung in Zeichen (abschaltbar in den Einstellungen)
- **Bosskämpfe**: Nach jedem Block von drei Lektionen wartet ein Boss (Schlackegolem bis Eiserner Meister). Jedes richtige Zeichen trifft ihn, jeder Tippfehler kostet dich Lebenspunkte. Ist das markierte Wort fertig, bevor sein Angriffsbalken voll ist, parierst du und konterst. Unter halber Lebensenergie wird er wütend und schneller
- **Funkenregen**: Arcade-Modus, bei dem fallende Wörter abgetippt werden
- **Schwachstellen-Training**: Übungstexte, die sich nach deinen Fehler- und Zeitdaten pro Taste richten
- **Statistik**: WPM-Verlauf und Fehler-Heatmap auf der Tastatur
- **Fortschritt pro Taste**: Fehlerquote und Zeit pro Anschlag im Tagesverlauf (Taste in der Statistik anklicken)
- **Code-Schmiede**: 5 Stufen Programmier-Sonderzeichen – Klammern, Operatoren, Strings, AltGr-Zeichen (`@ \ | ~ { } [ ]`)
- **Eigene Texte**: Text einfügen oder `.txt` laden; wird in Abschnitten getippt, Fortschritt wird gemerkt
- **Tastaturlayouts**: Deutsch (QWERTZ), Schweiz, US, UK, Colemak und Dvorak, jeweils mit ISO- oder ANSI-Bauform. Beim ersten Start erkennt die App das Layout des Systems, in den Einstellungen lässt es sich ändern. Lektionen, Grundreihe und Fingerhinweise richten sich nach dem gewählten Layout. Der Fortschritt ist für alle Layouts gemeinsam. *Hinweis:* Getestet ist bisher nur das deutsche Layout an einer echten Tastatur; die übrigen Layouts sind nur in der App selbst geprüft (umgestellt in den Einstellungen). Rückmeldungen mit echten CH-, US-, UK-, Colemak- oder Dvorak-Tastaturen sind willkommen`n- **Deutsch/Englisch**: Die Oberfläche gibt es auf Deutsch und Englisch. Beim ersten Start richtet sie sich nach der Systemsprache, umschalten lässt sie sich in den Einstellungen. Die Übungssprache (Wörter und Sätze) ist davon getrennt wählbar
- **Tastatur-LEDs** (experimentell): Auf einer ANVIL Native 75 MX leuchtet die nächste Taste auch auf der echten Tastatur, siehe [unten](#leds-der-echten-tastatur)

## Screenshots

| Lektion mit Geist | Bosskampf |
|---|---|
| ![Lektion: getippter Text, ein Tippfehler in Rot und der Geist als gestrichelter Rahmen](docs/screenshots/de-lesson.png) | ![Bosskampf gegen den Glutwurm mit Lebens- und Angriffsbalken](docs/screenshots/de-boss.png) |
| **Funkenregen** | **Fortschritt pro Taste** |
| ![Funkenregen: fallende Wörter über dem Amboss](docs/screenshots/de-game.png) | ![Statistik: Fehlerquote und Zeit pro Anschlag einer Taste, Heatmap auf der Tastatur](docs/screenshots/de-keychart.png) |

## Installation

Fertige Pakete für alle drei Systeme hängen an jedem Release:
**[Aktuelles Release herunterladen](https://github.com/elpatron68/glutfinger/releases/latest)**.
Dein Fortschritt wird lokal auf dem Rechner gespeichert und bleibt bei Updates erhalten.

### Windows (10/11, x64)

- **Installer** `glutfinger-<version>-win-x64-setup.exe`: ausführen – Glutfinger wird ohne Administratorrechte für den aktuellen Benutzer installiert und bekommt einen Eintrag im Startmenü. Deinstallieren über *Einstellungen → Apps*.
- **Portable** `glutfinger-<version>-win-x64-portable.exe`: keine Installation, einfach starten (z. B. vom USB-Stick).

Die Dateien sind nicht signiert, deshalb warnt SmartScreen beim ersten Start: **Weitere Informationen → Trotzdem ausführen**.

### macOS (ab 11)

1. Passendes Image wählen: `glutfinger-<version>-mac-arm64.dmg` für Apple Silicon (ab M1), `glutfinger-<version>-mac-x64.dmg` für Intel-Macs.
2. Die `.dmg` öffnen und **Glutfinger** in *Programme* ziehen.
3. Die App ist nicht signiert. Beim ersten Start mit Rechtsklick → **Öffnen** → **Öffnen** starten. Bei neueren macOS-Versionen stattdessen unter *Systemeinstellungen → Datenschutz & Sicherheit* auf **Dennoch öffnen** klicken.

### Linux (x64)

**AppImage** – läuft auf den meisten Distributionen:

```bash
chmod +x glutfinger-<version>-linux-x86_64.AppImage
./glutfinger-<version>-linux-x86_64.AppImage
```

Startet es nicht, fehlt meist FUSE 2 (`sudo apt install libfuse2`, unter Ubuntu 24.04 `libfuse2t64`).

**Debian/Ubuntu-Paket**:

```bash
sudo apt install ./glutfinger-<version>-linux-amd64.deb
```

Für die Tastatur-LEDs braucht dein Benutzer Zugriff auf die HID-Schnittstelle der Tastatur. Das erledigt eine udev-Regel (bisher nicht getestet):

```bash
echo 'KERNEL=="hidraw*", ATTRS{idVendor}=="7470", ATTRS{idProduct}=="0002", TAG+="uaccess"' | sudo tee /etc/udev/rules.d/70-glutfinger.rules
sudo udevadm control --reload-rules && sudo udevadm trigger
```

Danach die Tastatur einmal ab- und wieder anstecken.

## LEDs der echten Tastatur

Die nächste Taste leuchtet auf der ANVIL Native 75 MX in der Farbe des zuständigen Fingers, bei einem Fehler blinkt sie kurz rot.
Beim Ausschalten der LED-Ausgabe oder Schließen der App kommt die ursprüngliche Beleuchtung zurück. Die Funktion ist noch als experimentell markiert.

**Einrichten:** Einstellungen → „Tastatur verbinden“ → „LED-Ausgabe an Tastatur senden“ einschalten.
Danach verbindet sich die App bei jedem Start selbst und schaltet die Ausgabe wieder ein.

Die Diagnose-Buttons in den Einstellungen (Kanal prüfen, Tastentest, Zuordnung prüfen, Lauflicht, Status) bleiben für die Fehlersuche erhalten.

---

## Entwicklung

### Starten

Voraussetzung sind Node.js (LTS) und npm.

```bash
npm install
npm start
```

### Pakete bauen

```bash
npm run dist:linux   # AppImage + .deb
npm run dist:win     # Installer + portable .exe (am besten unter Windows bauen)
npm run dist:mac     # .dmg (nur unter macOS)
```

### UI-Tests

```bash
npm test               # startet die App mehrmals und bedient sie automatisch
npm run test:report    # HTML-Bericht des letzten Laufs öffnen (nach Fehlern)
```

Die Tests in `tests/ui` nutzen [Playwright](https://playwright.dev/) und steuern die echte Electron-App:
Navigation, Lektionen samt Tippfehlern, Punkte und Geist, Freischalten, eigene Texte, Funkenregen,
Bosskampf, Sprachumschaltung und Einstellungen. Jeder Test startet die App mit einem eigenen, leeren
Datenordner (`GLUTFINGER_USER_DATA`). Dein Fortschritt bleibt unberührt, und im Testbetrieb gibt die App
keine HID-Geräte frei, eine angeschlossene Tastatur wird also nie angesteuert. Die Tastenanschläge werden im
Fenster als `keydown` ausgelöst und hängen deshalb nicht vom Tastaturlayout des Rechners ab.

### So funktioniert die LED-Ausgabe

In `src/led.js` beschreibt die App nur „welche Taste in welcher Farbe“, Treiber setzen das um –
`VirtualDriver` für die Bildschirmtastatur, `HidDriver` für die echte Tastatur.
Das Protokoll stammt aus einem Mitschnitt von ANVIL Forge (`tools/forge-mitschnitt.js`):

- Raw HID: VID `0x7470`, PID `0x0002`, Usage-Page `0xFF60`, Usage `0x61`, Report-ID 0, 32 Byte, Antwort auf jede Anfrage
- `07 00 02 <LED> <R> <G> <B>` setzt die Farbe einer Taste, `08 00 02 <LED>` liest sie
- `07 00 03 <LED> <Helligkeit>` setzt die Helligkeit einer einzelnen Taste (Forge: `ff`)
- `07 00 01 01` schaltet die Tastenfarben ein. `09 00` / `09 03` schreibt in den Dauerspeicher, das macht die App nie
- Die LED-Nummern (85 LEDs) stehen in `LED_ORDER`. Prüfen lassen sie sich mit „Lauflicht (alle Tasten)“

### CI/CD

- **CI** (`.github/workflows/ci.yml`): Bei jedem Push und Pull Request auf `main` werden die Abhängigkeiten installiert, alle Skripte auf Syntaxfehler geprüft und die UI-Tests ausgeführt (unter Linux mit virtuellem Bildschirm). Schlägt ein Test fehl, hängt der Bericht mit Screenshots am Workflow-Lauf.
- **Release** (`.github/workflows/release.yml`): Ein Tag `v*` baut die App für Windows (Installer + portable), Linux (AppImage + deb) und macOS (dmg, Intel + Apple Silicon)
  und legt ein GitHub-Release mit allen Dateien an. Die Version kommt aus dem Tag, Tags mit Bindestrich (z. B. `v0.2.0-beta.1`) werden Vorabversionen.

```bash
git tag v0.1.0
git push origin v0.1.0
```

Die Builds sind nicht signiert (siehe [Installation](#installation)).

### Changelog

Alle Änderungen pro Version stehen in [CHANGELOG.md](CHANGELOG.md). Bei jedem Tag `v*` schreibt der Release-Workflow den Abschnitt der neuen Version
automatisch aus den Commit-Nachrichten seit dem letzten Tag fort (`tools/changelog.mjs`), committet ihn auf `main` und verwendet ihn als Text des GitHub-Release.

- Übernommen wird jeweils die erste Zeile der Commit-Nachricht.
- Commits, deren erste Zeile mit „CHANGELOG“ beginnt oder „[skip changelog]“ enthält, werden ausgelassen.
- Lokal baut `node tools/changelog.mjs --all` die Datei aus allen vorhandenen Tags neu auf.

## Lizenz

MIT – siehe [LICENSE](LICENSE).

## Datenschutz

Glutfinger speichert alles lokal. Außer einer abschaltbaren täglichen Update-Prüfung bei GitHub sendet die App nichts – siehe [privacy.md](privacy.md#deutsch).
