# Glutfinger

*The forge-fired touch-typing trainer*

**English** · [Deutsch](README.de.md)

A gamified touch-typing trainer for German ISO keyboards, running on Linux, Windows and macOS (Electron). Optionally, it lights up the next key on an ANVIL Native 75 MX in the colour of the finger to use. (*Glut* is German for embers.)

> Glutfinger is an independent hobby project and is not affiliated with or endorsed by ANVIL. Until v0.1.1 it was called "ANVIL Trainer".

## Getting started

```bash
npm install
npm start
```

## Building packages

```bash
npm run dist:linux   # AppImage + .deb
npm run dist:win     # installer + portable .exe (best built on Windows)
npm run dist:mac     # .dmg (macOS only)
```

## Features

- **15 lessons**, from the home row all the way to full sentences; new keys are unlocked step by step
- **Finger colours & live hint**: the next key lights up in the colour of the finger that should press it, including the correct Shift side
- **Stars, XP and ranks** (Apprentice → Legend of the Forge), combos, daily goal, streak and 15 achievements
- **Scores & high scores**: 10 points per correct keystroke × combo multiplier (up to ×3), −20 per error, and at the end × a speed factor (WPM/25, clamped to 0.5–3). Every lesson, every Code Forge level, weak-spot training and custom texts each keep their own top-10 list (overview under Stats)
- **Ghost**: your fastest run races along with you as a dashed outline in the text, and the HUD shows your lead in characters (can be turned off in Settings)
- **Boss fights**: after every block of three lessons a boss awaits (from the Slag Golem to the Iron Master). Every correct character hits it, every typo costs you health points. Finish the highlighted word before its attack bar fills up and you parry and counter-attack. Below half health it becomes enraged and speeds up
- **Spark Rain**: an arcade mode where you type falling words before they hit the ground
- **Weak-spot training**: practice texts generated from your per-key error and timing data
- **Stats**: WPM history and an error heatmap on the keyboard
- **Per-key progress**: error rate and time per keystroke over the days (click a key in Stats)
- **Code Forge**: 5 levels of programming symbols – brackets, operators, strings and AltGr characters (`@ \ | ~ { } [ ]`)
- **Custom texts**: paste a text or load a `.txt` file; it is typed in sections and your progress is saved
- **German/English**: the interface is available in German and English. On first launch it follows the system language; you can switch it in Settings. In English, the practice words and sentences also come from an English word list – the keyboard layout stays ISO-DE

## LEDs on the physical keyboard

On the ANVIL Native 75 MX, the next key lights up in the colour of the finger responsible for it and briefly flashes red on a mistake.
When you turn LED output off or close the app, the original lighting is restored.

**Setup:** Settings → "Connect keyboard" → enable "Send LED output to keyboard".
From then on, the app reconnects automatically on every start and turns the output back on.

**How it works** (`src/led.js`): the app only describes "which key in which colour"; drivers take care of the rest –
`VirtualDriver` for the on-screen keyboard, `HidDriver` for the physical keyboard.
The protocol was reverse-engineered from a capture of ANVIL Forge (`tools/forge-mitschnitt.js`):

- Raw HID: VID `0x7470`, PID `0x0002`, Usage Page `0xFF60`, Usage `0x61`, Report ID 0, 32 bytes, the keyboard answers every request
- `07 00 02 <LED> <R> <G> <B>` sets the colour of a key, `08 00 02 <LED>` reads it back
- `07 00 03 <LED> <brightness>` sets the brightness of a single key (Forge uses `ff`)
- `07 00 01 01` enables per-key colours. `09 00` / `09 03` writes to persistent memory – the app never does that
- The LED indices (85 LEDs) are defined in `LED_ORDER`. You can verify them with "Chase light (all keys)"

The diagnostic buttons in Settings (check channel, key test, check mapping, chase light, status) are kept for troubleshooting.

## CI/CD

- **CI** (`.github/workflows/ci.yml`): on every push and pull request to `main`, dependencies are installed and all scripts are checked for syntax errors.
- **Release** (`.github/workflows/release.yml`): pushing a `v*` tag builds the app for Windows (installer + portable), Linux (AppImage + deb) and macOS (dmg, Intel + Apple Silicon)
  and creates a GitHub release with all files attached. The version is taken from the tag; tags containing a hyphen (e.g. `v0.2.0-beta.1`) become pre-releases.

```bash
git tag v0.1.0
git push origin v0.1.0
```

The builds are not code-signed: Windows shows a SmartScreen warning on first launch, and on macOS you need to right-click → Open.

### Changelog

All changes per version are listed in [CHANGELOG.md](CHANGELOG.md). For every `v*` tag, the release workflow automatically adds the new version's section
from the commit messages since the previous tag (`tools/changelog.mjs`), commits it to `main` and uses it as the GitHub release notes.

- Only the first line of each commit message is used.
- Commits whose first line starts with "CHANGELOG" or contains "[skip changelog]" are skipped.
- Locally, `node tools/changelog.mjs --all` rebuilds the file from all existing tags.

## License

MIT – see [LICENSE](LICENSE).
