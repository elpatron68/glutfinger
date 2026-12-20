# Security Policy / Sicherheit

[English](#english) · [Deutsch](#deutsch)

## English

### Supported versions

Glutfinger is a small hobby project. Only the **latest release** receives fixes. Please update before reporting a problem – the app tells you when a new version is available (*Settings → Updates*).

| Version | Supported |
| ------- | --------- |
| latest release | :white_check_mark: |
| older versions | :x: |

### Reporting a vulnerability

Please **do not** open a public issue for security problems. Instead, use GitHub's private reporting: [Report a vulnerability](https://github.com/elpatron68/glutfinger/security/advisories/new).

Please include the app version, your operating system and the steps to reproduce the problem. You will usually get a first answer within a week. If the report is confirmed, a fixed release follows as soon as possible and the advisory is published afterwards. If it is declined, you will get a short explanation.

### Scope

Relevant are, for example:

- the Electron configuration (context isolation, sandbox, Content Security Policy, permission handlers),
- the update check (`main.js`, request to `api.github.com`; it only shows a notice and never downloads or runs anything),
- the WebHID access to the keyboard (`src/led.js`),
- the release pipeline (`.github/workflows`).

The builds are **not code-signed**. Only download them from the [GitHub releases](https://github.com/elpatron68/glutfinger/releases) of this repository.

## Deutsch

### Unterstützte Versionen

Glutfinger ist ein kleines Hobbyprojekt. Fehlerbehebungen gibt es nur für das **neueste Release**. Bitte aktualisiere vor einer Meldung – die App weist dich auf neue Versionen hin (*Einstellungen → Updates*).

| Version | Unterstützt |
| ------- | ----------- |
| neuestes Release | :white_check_mark: |
| ältere Versionen | :x: |

### Sicherheitslücke melden

Bitte Sicherheitsprobleme **nicht** als öffentliches Issue melden, sondern über die private Meldefunktion von GitHub: [Sicherheitslücke melden](https://github.com/elpatron68/glutfinger/security/advisories/new).

Bitte gib die App-Version, dein Betriebssystem und die Schritte an, mit denen sich das Problem nachstellen lässt. Eine erste Antwort kommt in der Regel innerhalb einer Woche. Bestätigt sich die Meldung, folgt so bald wie möglich ein Release mit der Korrektur, danach wird der Hinweis veröffentlicht. Wird sie abgelehnt, bekommst du eine kurze Begründung.

### Was dazugehört

Relevant sind zum Beispiel:

- die Electron-Konfiguration (Context Isolation, Sandbox, Content Security Policy, Berechtigungen),
- die Update-Prüfung (`main.js`, Anfrage an `api.github.com`; sie zeigt nur einen Hinweis und lädt oder startet nie etwas),
- der WebHID-Zugriff auf die Tastatur (`src/led.js`),
- die Release-Pipeline (`.github/workflows`).

Die Builds sind **nicht signiert**. Lade sie nur von den [GitHub-Releases](https://github.com/elpatron68/glutfinger/releases) dieses Repositorys herunter.