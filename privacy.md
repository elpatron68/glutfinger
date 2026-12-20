# Privacy / Datenschutz

[English](#english) · [Deutsch](#deutsch)

---

## English

Glutfinger is a desktop app that works entirely on your computer. It has no user account, no telemetry, no analytics, and no advertising. The only network request the app makes on its own is an optional update check (see below). The developer does not receive any data from the app.

### What is stored, and where

All data stays on your computer, in the app's local storage (`localStorage`) in the user data folder:

| System | Folder |
|---|---|
| Windows | `%APPDATA%\Glutfinger` |
| macOS | `~/Library/Application Support/Glutfinger` |
| Linux | `~/.config/Glutfinger` |

The app stores:

- **Progress:** XP, rank, achievements, daily streak, completed lessons and stars, boss fights
- **Results:** speed (WPM), accuracy, points and date for each round, plus the top-10 leaderboards
- **Ghost:** for your best round in each mode, only the time taken for each typed character
- **Per-key statistics:** for each character and day, the number of hits and errors and the total time. **What you type is not recorded as text.**
- **Custom texts** that you add yourself, including your reading position
- **Settings:** interface and practice language, keyboard layout and form factor, sound, finger colours, daily goal, ghost and LED options

The app detects your keyboard layout locally via the system (`navigator.keyboard.getLayoutMap`). Nothing about it is sent anywhere.

### Keyboard LEDs (WebHID)

The app only accesses an ANVIL keyboard if you select it yourself under *Settings → Connect keyboard*. It then sends lighting commands (key colour and brightness) to the keyboard and reads the keyboard's replies. This connection is direct, over USB, and does not leave your computer. When you close the app, the original lighting is restored.

### Network

Apart from the update check, the app does not make any network connections. Its Content Security Policy only allows resources that are bundled with the app.

**Update check:** at most once a day, when the app starts, it asks the public GitHub API (`api.github.com`) for the latest release of Glutfinger. The request contains no personal data and no data from the app. It only reveals what any web request reveals: your IP address, the time and a user agent with the installed app version (`Glutfinger/x.y.z`). The answer is the version number and a link to the download page. If there is a newer version, the app shows a notice. Nothing is downloaded or installed automatically. The time of the last check is stored locally. You can switch the check off under *Settings → Updates*; you can still check manually with *Check now*. [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) applies to this request.

Two more exceptions are outside the app's control:

- **Links:** if you open a link, it opens in your default browser. The browser's privacy policy then applies.
- **Spell checking on Linux:** the app is built on Electron/Chromium. On Linux, Chromium can download spell-checking dictionaries from Google servers the first time you type in a text field (for example, when adding a custom text). Windows and macOS use the system's own spell checker.

Downloading the app from GitHub Releases is subject to [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

### Deleting your data

- *Settings → Reset progress* deletes progress, statistics, results, ghosts and custom texts, and resets sound, finger colours, daily goal, ghost and update check options. Language, keyboard layout and LED connection settings are kept.
- To remove everything, close the app and delete the folder listed above. Uninstalling the app does not necessarily remove this folder.

### Contact

Questions about privacy: please open an [issue on GitHub](https://github.com/elpatron68/glutfinger/issues).

---

## Deutsch

Glutfinger ist eine Desktop-App, die vollständig auf deinem Rechner arbeitet. Es gibt kein Benutzerkonto, keine Telemetrie, keine Analyse, keine Werbung. Die einzige Netzwerkanfrage, die die App von sich aus stellt, ist eine abschaltbare Update-Prüfung (siehe unten). Der Entwickler erhält keine Daten aus der App.

### Was gespeichert wird und wo

Alle Daten bleiben auf deinem Rechner, im lokalen Speicher der App (`localStorage`) im Benutzerdatenordner:

| System | Ordner |
|---|---|
| Windows | `%APPDATA%\Glutfinger` |
| macOS | `~/Library/Application Support/Glutfinger` |
| Linux | `~/.config/Glutfinger` |

Die App speichert:

- **Fortschritt:** XP, Rang, Achievements, Tagesserie, abgeschlossene Lektionen und Sterne, Bosskämpfe
- **Ergebnisse:** Tempo (WPM), Genauigkeit, Punkte und Datum jeder Runde sowie die Top-10-Bestenlisten
- **Geist:** für deine beste Runde pro Modus nur die benötigte Zeit je getipptem Zeichen
- **Statistik pro Taste:** für jedes Zeichen und jeden Tag die Zahl der Treffer und Fehler sowie die Gesamtzeit. **Was du tippst, wird nicht als Text aufgezeichnet.**
- **Eigene Texte**, die du selbst hinzufügst, samt Lesestelle
- **Einstellungen:** Sprache der Oberfläche und der Übungen, Tastaturlayout und Bauform, Ton, Fingerfarben, Tagesziel, Geist und LED-Optionen

Das Tastaturlayout erkennt die App lokal über das System (`navigator.keyboard.getLayoutMap`). Dabei wird nichts übertragen.

### LEDs der Tastatur (WebHID)

Die App greift nur dann auf eine ANVIL-Tastatur zu, wenn du sie unter *Einstellungen → Tastatur verbinden* selbst auswählst. Sie sendet dann Beleuchtungsbefehle (Farbe und Helligkeit einzelner Tasten) an die Tastatur und liest deren Antworten. Diese Verbindung läuft direkt über USB und verlässt deinen Rechner nicht. Beim Beenden stellt die App die ursprüngliche Beleuchtung wieder her.

### Netzwerk

Abgesehen von der Update-Prüfung baut die App keine Netzwerkverbindungen auf. Ihre Content Security Policy erlaubt nur Ressourcen, die in der App enthalten sind.

**Update-Prüfung:** Höchstens einmal am Tag fragt die App beim Start die öffentliche GitHub-API (`api.github.com`) nach dem neuesten Release von Glutfinger. Die Anfrage enthält keine persönlichen Daten und keine Daten aus der App. Sie verrät nur, was jede Webanfrage verrät: deine IP-Adresse, die Uhrzeit und eine Kennung mit der installierten App-Version (`Glutfinger/x.y.z`). Als Antwort kommen die Versionsnummer und ein Link zur Download-Seite. Gibt es eine neuere Version, zeigt die App einen Hinweis. Es wird nichts automatisch heruntergeladen oder installiert. Der Zeitpunkt der letzten Prüfung wird lokal gespeichert. Unter *Einstellungen → Updates* lässt sich die Prüfung abschalten; mit *Jetzt prüfen* geht es dann weiterhin von Hand. Für diese Anfrage gilt die [Datenschutzerklärung von GitHub](https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement).

Zwei weitere Ausnahmen liegen außerhalb der App:

- **Links:** Öffnest du einen Link, erscheint er in deinem Standardbrowser. Dann gilt dessen Datenschutzerklärung.
- **Rechtschreibprüfung unter Linux:** Die App basiert auf Electron/Chromium. Unter Linux kann Chromium beim ersten Tippen in ein Textfeld (zum Beispiel beim Hinzufügen eines eigenen Textes) Wörterbücher für die Rechtschreibprüfung von Servern von Google laden. Windows und macOS nutzen die Rechtschreibprüfung des Systems.

Für den Download der App über GitHub Releases gilt die [Datenschutzerklärung von GitHub](https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement).

### Daten löschen

- *Einstellungen → Fortschritt zurücksetzen* löscht Fortschritt, Statistik, Ergebnisse, Geister und eigene Texte und setzt Ton, Fingerfarben, Tagesziel, Geist-Option und Update-Prüfung zurück. Sprache, Tastaturlayout und die Einstellungen zur LED-Verbindung bleiben erhalten.
- Um alles zu entfernen, beende die App und lösche den oben genannten Ordner. Beim Deinstallieren wird dieser Ordner nicht unbedingt mit entfernt.

### Kontakt

Fragen zum Datenschutz: bitte ein [Issue auf GitHub](https://github.com/elpatron68/glutfinger/issues) öffnen.
