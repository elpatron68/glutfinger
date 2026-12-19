// Einstellungen und Sprache
const { test, expect, nav } = require('./fixtures');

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
