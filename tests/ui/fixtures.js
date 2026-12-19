// Gemeinsame Bausteine der UI-Tests.
//
// Jeder Test bekommt über die Fixture `glut` eine frisch gestartete App mit eigenem, leerem
// Datenordner (Umgebungsvariable GLUTFINGER_USER_DATA, siehe main.js). Dein echter Fortschritt
// bleibt so unberührt, und die Tests beeinflussen sich nicht gegenseitig.
//
// Tastenanschläge werden als KeyboardEvent direkt im Fenster ausgelöst. Playwrights eigene
// Tastatur kennt nur das US-Layout und könnte z. B. „ö“ oder „ß“ nicht als keydown senden.
const { test: base, expect, _electron: electron } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const LANG_KEY = 'anvil-trainer-lang';
const LAYOUT_KEY = 'glutfinger-layout';

// first = erster Start mit frischem Profil: dann Sprache und Layout für die Tests festlegen.
async function launch(userData, lang, first) {
  const electronApp = await electron.launch({
    // --no-sandbox: Die Linux-Runner von GitHub erlauben Chromiums Sandbox nicht.
    // --mute-audio: Die Tests sollen nicht piepen.
    args: [...(process.env.CI ? ['--no-sandbox'] : []), '--mute-audio', ROOT],
    cwd: ROOT,
    env: { ...process.env, GLUTFINGER_USER_DATA: userData },
  });
  const page = await electronApp.firstWindow();
  await page.locator('#view h1').first().waitFor();
  // Beim ersten Start übernimmt die App das Layout des Systems und lädt dabei eventuell neu.
  // Das abwarten – danach stellen die Tests fest auf das deutsche Layout (ISO), unabhängig vom Rechner.
  await page.waitForFunction((k) => localStorage.getItem(k), LAYOUT_KEY, { timeout: 3000 }).catch(() => {});
  await page.waitForLoadState();
  await page.locator('#view h1').first().waitFor();
  const want = [...(first ? [[LAYOUT_KEY, 'de']] : []), ...(lang ? [[LANG_KEY, lang]] : [])];
  const differs = await page.evaluate((w) => w.some(([k, v]) => localStorage.getItem(k) !== v), want);
  if (differs) {
    await page.evaluate((w) => { for (const [k, v] of w) localStorage.setItem(k, v); }, want);
    await page.reload();
    await page.locator('#view h1').first().waitFor();
  }
  return { electronApp, page };
}

const test = base.extend({
  // Sprache der App im Test; einzelne Dateien können per test.use({ lang: 'en' }) umstellen.
  lang: ['de', { option: true }],

  glut: async ({ lang }, use, testInfo) => {
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'glutfinger-ui-'));
    let cur = await launch(userData, lang, true);
    const ctl = {
      get page() { return cur.page; },
      get app() { return cur.electronApp; },
      userData,
      /** App beenden und mit demselben Datenordner neu starten */
      async restart() {
        await cur.electronApp.close();
        cur = await launch(userData, null);
        return cur.page;
      },
    };
    await use(ctl);
    if (testInfo.status !== testInfo.expectedStatus) {
      try {
        await testInfo.attach('screenshot', { body: await cur.page.screenshot(), contentType: 'image/png' });
      } catch { /* Fenster schon zu */ }
    }
    await cur.electronApp.close().catch(() => {});
    fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  },
});

/** Zeichen nacheinander als keydown-Ereignisse senden ("\n" wird zu Enter) */
async function typeChars(page, text, delayMs = 3) {
  await page.evaluate(async ([t, d]) => {
    for (const ch of t) {
      const key = ch === '\n' ? 'Enter' : ch;
      window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await new Promise((r) => setTimeout(r, d));
    }
  }, [text, delayMs]);
}

/** Eine einzelne benannte Taste senden (z. B. 'Escape', ' ') */
function pressKey(page, key) {
  return page.evaluate((k) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  }, key);
}

/** Noch zu tippender Text ab der Schreibmarke (leer, wenn keine Übung läuft) */
function remainingText(page) {
  return page.$$eval('#typing span', (spans) => {
    const i = spans.findIndex((s) => s.classList.contains('cur'));
    if (i < 0) return '';
    return spans.slice(i).map((s) => (s.textContent === '\u00a0' ? ' ' : s.textContent)).join('');
  });
}

/** Die laufende Übung fehlerfrei zu Ende tippen (auch Bosskämpfe, deren Text nachwächst) */
async function typeToEnd(page) {
  for (let round = 0; round < 40; round++) {
    const rest = await remainingText(page);
    if (!rest) return;
    await typeChars(page, rest);
  }
  throw new Error('Übung wurde nicht fertig');
}

/**
 * Lektionen als bestanden eintragen (3 Sterne), ohne sie durchzutippen.
 * Nutzt dieselbe store-Instanz wie die App, weil ES-Module pro URL nur einmal geladen werden.
 */
function seedLessons(page, count) {
  return page.evaluate(async (n) => {
    const { store } = await import(new URL('store.js', location.href).href);
    const { LESSONS } = await import(new URL('lessons.js', location.href).href);
    for (const l of LESSONS.slice(0, n)) store.data.lessons[l.id] = { stars: 3, bestWpm: 40, bestAcc: 100 };
    store.save();
  }, count);
}

/** Taste (KeyboardEvent.code) auf der Bildschirmtastatur, die das Zeichen erzeugt */
function codeForChar(page, ch) {
  return page.evaluate(async (c) => {
    const { CHAR_MAP } = await import(new URL('layout.js', location.href).href);
    return CHAR_MAP.get(c)?.code ?? null;
  }, ch);
}

const nav = (page, view) => page.locator(`nav button[data-view="${view}"]`).click();

module.exports = { test, expect, typeChars, pressKey, remainingText, typeToEnd, seedLessons, codeForChar, nav };
