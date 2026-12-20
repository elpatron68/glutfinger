# Glutfinger

**/ˈɡluːtˌfɪŋɐ/**

*The forge-fired touch-typing trainer*

[![Latest release](https://img.shields.io/github/v/release/elpatron68/glutfinger?label=release)](https://github.com/elpatron68/glutfinger/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/elpatron68/glutfinger/total)](https://github.com/elpatron68/glutfinger/releases)
[![CI](https://github.com/elpatron68/glutfinger/actions/workflows/ci.yml/badge.svg)](https://github.com/elpatron68/glutfinger/actions/workflows/ci.yml)
[![Release build](https://github.com/elpatron68/glutfinger/actions/workflows/release.yml/badge.svg)](https://github.com/elpatron68/glutfinger/actions/workflows/release.yml)
[![Platforms](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-informational)](#installation)
[![Electron](https://img.shields.io/github/package-json/dependency-version/elpatron68/glutfinger/dev/electron)](https://www.electronjs.org/)
[![Layout](https://img.shields.io/badge/layouts-DE%20%7C%20CH%20%7C%20US%20%7C%20UK%20%7C%20Colemak%20%7C%20Dvorak-orange)](#features)
[![Language](https://img.shields.io/badge/language-EN%20%7C%20DE-blue)](README.de.md)
[![License: MIT](https://img.shields.io/github/license/elpatron68/glutfinger)](LICENSE)

**English** · [Deutsch](README.de.md)

A gamified touch-typing trainer for German, Swiss German, US, UK, Colemak and Dvorak layouts (ISO and ANSI keyboards), running on Linux, Windows and macOS (Electron). Optionally, it lights up the next key on an ANVIL Native 75 MX in the colour of the finger to use. (*Glut* is German for embers.)

> Glutfinger is an independent hobby project and is not affiliated with or endorsed by ANVIL. Until v0.1.1 it was called "ANVIL Trainer".

![Glutfinger home screen with the on-screen keyboard in finger colours](docs/screenshots/en-home.png)

## Features

- **15 lessons**, from the home row all the way to full sentences; new keys are unlocked step by step
- **Finger colours & live hint**: the next key lights up in the colour of the finger that should press it, including the correct Shift side
- **Stars, XP and ranks** (Apprentice → Legend of the Forge), combos, daily goal, streak and 18 achievements
- **Scores & high scores**: 10 points per correct keystroke × combo multiplier (up to ×3), −20 per error, and at the end × a speed factor (WPM/25, clamped to 0.5–3). Every lesson, every Code Forge level, weak-spot training and custom texts each keep their own top-10 list (overview under Stats)
- **Ghost**: your fastest run races along with you as a dashed outline in the text, and the HUD shows your lead in characters (can be turned off in Settings)
- **Boss fights**: after every block of three lessons a boss awaits (from the Slag Golem to the Iron Master). Every correct character hits it, every typo costs you health points. Finish the highlighted word before its attack bar fills up and you parry and counter-attack. Below half health it becomes enraged and speeds up
- **Spark Rain**: an arcade mode where you type falling words before they hit the ground
- **Weak-spot training**: practice texts generated from your per-key error and timing data
- **Stats**: WPM history and an error heatmap on the keyboard
- **Per-key progress**: error rate and time per keystroke over the days (click a key in Stats)
- **Code Forge**: 5 levels of programming symbols – brackets, operators, strings and AltGr characters (`@ \ | ~ { } [ ]`)
- **Custom texts**: paste a text or load a `.txt` file; it is typed in sections and your progress is saved
- **Keyboard layouts**: German (QWERTZ), Swiss, US, UK, Colemak and Dvorak, each with an ISO or ANSI form factor. On first launch the app detects the system layout; you can change it in Settings. Lessons, home row and finger hints follow the selected layout. Progress is shared across all layouts. *Note:* so far only the German layout has been tested on a real keyboard; the other layouts have only been checked inside the app (switched in Settings). Feedback from real Swiss, US, UK, Colemak or Dvorak keyboards is welcome`n- **German/English**: the interface is available in German and English. On first launch it follows the system language; you can switch it in Settings. The practice language (words and sentences) can be chosen separately
- **Keyboard LEDs** (experimental): on an ANVIL Native 75 MX the next key lights up on the physical keyboard, see [below](#leds-on-the-physical-keyboard)

## Screenshots

| Lesson with ghost | Boss fight |
|---|---|
| ![Lesson: typed text, a typo in red and the ghost as a dashed frame](docs/screenshots/en-lesson.png) | ![Boss fight against the Ember Wyrm with health and attack bars](docs/screenshots/en-boss.png) |
| **Spark Rain** | **Per-key progress** |
| ![Spark Rain: falling words above the anvil](docs/screenshots/en-game.png) | ![Stats: error rate and time per keystroke for one key, heatmap on the keyboard](docs/screenshots/en-keychart.png) |

## Installation

Ready-made packages for all three systems are attached to every release:
**[Download the latest release](https://github.com/elpatron68/glutfinger/releases/latest)**.
Your progress is stored locally on your computer and survives updates.

### Windows (10/11, x64)

- **Installer** `glutfinger-<version>-win-x64-setup.exe`: run it – Glutfinger is installed for the current user without admin rights and gets a Start menu entry. Uninstall via *Settings → Apps*.
- **Portable** `glutfinger-<version>-win-x64-portable.exe`: no installation, just start it (e.g. from a USB stick).

The files are not code-signed, so SmartScreen warns on first launch: click **More info → Run anyway**.

### macOS (11 or later)

1. Pick the right image: `glutfinger-<version>-mac-arm64.dmg` for Apple Silicon (M1 and later), `glutfinger-<version>-mac-x64.dmg` for Intel Macs.
2. Open the `.dmg` and drag **Glutfinger** into *Applications*.
3. The app is not signed. On first launch, right-click it → **Open** → **Open**. On recent macOS versions you may instead have to go to *System Settings → Privacy & Security* and click **Open Anyway**.

### Linux (x64)

**AppImage** – runs on most distributions:

```bash
chmod +x glutfinger-<version>-linux-x86_64.AppImage
./glutfinger-<version>-linux-x86_64.AppImage
```

If it does not start, FUSE 2 is usually missing (`sudo apt install libfuse2`, on Ubuntu 24.04 `libfuse2t64`).

**Debian/Ubuntu package**:

```bash
sudo apt install ./glutfinger-<version>-linux-amd64.deb
```

For the keyboard LEDs, your user needs access to the keyboard's HID interface. A udev rule takes care of that (untested so far):

```bash
echo 'KERNEL=="hidraw*", ATTRS{idVendor}=="7470", ATTRS{idProduct}=="0002", TAG+="uaccess"' | sudo tee /etc/udev/rules.d/70-glutfinger.rules
sudo udevadm control --reload-rules && sudo udevadm trigger
```

Then unplug the keyboard and plug it back in.

## LEDs on the physical keyboard

On the ANVIL Native 75 MX, the next key lights up in the colour of the finger responsible for it and briefly flashes red on a mistake.
When you turn LED output off or close the app, the original lighting is restored. The feature is still marked as experimental.

**Setup:** Settings → "Connect keyboard" → enable "Send LED output to keyboard".
From then on, the app reconnects automatically on every start and turns the output back on.

The diagnostic buttons in Settings (check channel, key test, check mapping, chase light, status) are kept for troubleshooting.

---

## Development

### Getting started

Requires Node.js (LTS) and npm.

```bash
npm install
npm start
```

### Building packages

```bash
npm run dist:linux   # AppImage + .deb
npm run dist:win     # installer + portable .exe (best built on Windows)
npm run dist:mac     # .dmg (macOS only)
```

### UI tests

```bash
npm test               # launches the app several times and drives it automatically
npm run test:report    # open the HTML report of the last run (after failures)
```

The tests in `tests/ui` use [Playwright](https://playwright.dev/) to drive the real Electron app:
navigation, lessons including typos, points and the ghost, unlocking, custom texts, Spark Rain,
boss fights, language switching and settings. Each test launches the app with its own empty data folder
(`GLUTFINGER_USER_DATA`). Your progress is left untouched, and in test mode the app grants no HID devices,
so a connected keyboard is never driven. Keystrokes are dispatched as `keydown` events inside the window,
so they don't depend on the keyboard layout of the machine.

### How the LED output works

In `src/led.js`, the app only describes "which key in which colour"; drivers take care of the rest –
`VirtualDriver` for the on-screen keyboard, `HidDriver` for the physical keyboard.
The protocol was reverse-engineered from a capture of ANVIL Forge (`tools/forge-mitschnitt.js`):

- Raw HID: VID `0x7470`, PID `0x0002`, Usage Page `0xFF60`, Usage `0x61`, Report ID 0, 32 bytes, the keyboard answers every request
- `07 00 02 <LED> <R> <G> <B>` sets the colour of a key, `08 00 02 <LED>` reads it back
- `07 00 03 <LED> <brightness>` sets the brightness of a single key (Forge uses `ff`)
- `07 00 01 01` enables per-key colours. `09 00` / `09 03` writes to persistent memory – the app never does that
- The LED indices (85 LEDs) are defined in `LED_ORDER`. You can verify them with "Chase light (all keys)"

### CI/CD

- **CI** (`.github/workflows/ci.yml`): on every push and pull request to `main`, dependencies are installed, all scripts are checked for syntax errors and the UI tests are run (on Linux with a virtual display). If a test fails, the report including screenshots is attached to the workflow run.
- **Release** (`.github/workflows/release.yml`): pushing a `v*` tag builds the app for Windows (installer + portable), Linux (AppImage + deb) and macOS (dmg, Intel + Apple Silicon)
  and creates a GitHub release with all files attached. The version is taken from the tag; tags containing a hyphen (e.g. `v0.2.0-beta.1`) become pre-releases.

```bash
git tag v0.1.0
git push origin v0.1.0
```

The builds are not code-signed (see [Installation](#installation)).

### Changelog

All changes per version are listed in [CHANGELOG.md](CHANGELOG.md). For every `v*` tag, the release workflow automatically adds the new version's section
from the commit messages since the previous tag (`tools/changelog.mjs`), commits it to `main` and uses it as the GitHub release notes.

- Only the first line of each commit message is used.
- Commits whose first line starts with "CHANGELOG" or contains "[skip changelog]" are skipped.
- Locally, `node tools/changelog.mjs --all` rebuilds the file from all existing tags.

## License

MIT – see [LICENSE](LICENSE).

## Privacy

Glutfinger stores everything locally. Apart from an optional daily update check against GitHub, it sends nothing – see [privacy.md](privacy.md).
