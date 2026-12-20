// Einstellungen und Sprache
const { test, expect, nav, seedLessons } = require('./fixtures');

test('Sprache umschalten: Oberfläche auf Englisch, bleibt nach Neustart', async ({ glut }) => {
  let page = glut.page;
  await nav(page, 'settings');
  await Promise.all([
    page.waitForEvent('load'),
    page.locator('#sLang').selectOption('en'),
  ]);
  await expect(page.locator('#view h1')).toHaveText('Welcome to the Forge');
  await expect(page.locator('nav button[data-view="lessons"]')).toHaveText('Lessons');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  page = await glut.restart();
  await expect(page.locator('#view h1')).toHaveText('Welcome to the Forge');
  await nav(page, 'settings');
  await expect(page.locator('#view h1')).toHaveText('Settings');
  await expect(page.locator('#sLang')).toHaveValue('en');
});

test('Layout umschalten: Colemak (ANSI) mit eigener Grundreihe, Fortschritt bleibt', async ({ glut }) => {
  let page = glut.page;
  const kb = page.locator('#keyboard');
  // DE (ISO): Taste links neben Y vorhanden, Grundreihe A S D F – J K L Ö
  await expect(kb.locator('.key[data-code="IntlBackslash"]')).toHaveCount(1);
  await expect(page.locator('#view')).toContainText('J K L Ö');

  await nav(page, 'settings');
  await Promise.all([page.waitForEvent('load'), page.locator('#sLayout').selectOption('colemak')]);
  // ANSI: keine Taste neben der linken Shift-Taste, kein hohes Enter
  await expect(kb.locator('.key[data-code="IntlBackslash"]')).toHaveCount(0);
  await expect(kb.locator('.key.iso')).toHaveCount(0);
  await expect(kb.locator('.key[data-code="KeyS"]')).toContainText('R');
  await expect(page.locator('#view')).toContainText('A R S T');

  // Erste Lektion übt jetzt a r s t
  await nav(page, 'lessons');
  await page.locator('.lesson[data-i="0"]').click();
  const text = await page.locator('#typing').innerText();
  expect(text.replace(/\s/g, '')).toMatch(/^[arst]+$/);

  page = await glut.restart();
  await nav(page, 'settings');
  await expect(page.locator('#sLayout')).toHaveValue('colemak');
  await expect(page.locator('#sGeo')).toHaveValue('auto');
});

test('Übungssprache getrennt von der Oberfläche', async ({ glut }) => {
  const { page } = glut;
  await nav(page, 'settings');
  await Promise.all([page.waitForEvent('load'), page.locator('#sTextLang').selectOption('en')]);
  await expect(page.locator('#view h1')).toHaveText('Willkommen in der Schmiede');
  await nav(page, 'settings');
  await expect(page.locator('#sTextLang')).toHaveValue('en');
  // Satzlektion freischalten: Die Sätze sind englisch, die Oberfläche bleibt deutsch
  await seedLessons(page, 14);
  await nav(page, 'lessons');
  await page.locator('.lesson[data-i="14"]').click();
  await expect(page.locator('#view h1').first()).toContainText('Ganze Sätze');
  const text = await page.locator('#typing').innerText();
  expect(text).toMatch(/\b(the|and|with|on|my|I)\b/);
  expect(text).not.toMatch(/[äöüß]/);
});

test.describe('englische Oberfläche', () => {
  test.use({ lang: 'en' });

  test('Lektionen und Ansichten sind übersetzt', async ({ glut }) => {
    const { page } = glut;
    await nav(page, 'lessons');
    await expect(page.locator('#view h1').first()).toHaveText('Lessons');
    await expect(page.locator('.lesson[data-i="1"]')).toContainText('Locked');
    await nav(page, 'game');
    await expect(page.locator('#view h1').first()).toHaveText('Spark Rain');
  });
});

test('Fingerfarben abschalten wirkt sofort und wird gespeichert', async ({ glut }) => {
  let page = glut.page;
  const keyA = () => page.locator('#keyboard .key[data-code="KeyA"]');
  await nav(page, 'settings');
  await page.locator('#sFc').uncheck();
  await expect(keyA()).not.toHaveClass(/\bfinger\b/);

  page = await glut.restart();
  await expect(keyA()).not.toHaveClass(/\bfinger\b/);
  await nav(page, 'settings');
  await expect(page.locator('#sFc')).not.toBeChecked();
});

test('ohne verbundene Tastatur lässt sich die LED-Ausgabe nicht einschalten', async ({ glut }) => {
  const { page } = glut;
  await nav(page, 'settings');
  const hidOn = page.locator('#hidOn');
  await expect(hidOn).not.toBeChecked();
  await hidOn.click();
  await expect(hidOn).not.toBeChecked();
  await expect(page.locator('#hidInfo')).toContainText('Tastatur verbinden');
});

test('Update-Prüfung: im Testbetrieb keine Anfrage, Schalter bleibt gespeichert', async ({ glut }) => {
  let page = glut.page;
  await nav(page, 'settings');
  await expect(page.locator('#sUpd')).toBeChecked();
  await page.locator('#updNow').click();
  await expect(page.locator('#updInfo')).toContainText('Testbetrieb');
  await page.locator('#sUpd').uncheck();
  page = await glut.restart();
  await nav(page, 'settings');
  await expect(page.locator('#sUpd')).not.toBeChecked();
  await expect(page.locator('.toast.update')).toHaveCount(0);
});
