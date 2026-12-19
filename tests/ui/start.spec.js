// Start, Navigation und Bildschirmtastatur
const { test, expect, nav } = require('./fixtures');

test('startet in der Schmiede mit Titel und Bildschirmtastatur', async ({ glut }) => {
  const { page } = glut;
  await expect(page).toHaveTitle(/^Glutfinger – /);
  await expect(page.locator('#view h1')).toHaveText('Willkommen in der Schmiede');
  await expect(page.locator('nav button.active')).toHaveAttribute('data-view', 'home');

  // ISO-DE-Tastatur: alle Buchstaben inklusive Umlaute und die ISO-Taste links neben Y
  const kb = page.locator('#keyboard');
  for (const code of ['KeyA', 'KeyZ', 'KeyY', 'Semicolon', 'Quote', 'BracketLeft', 'IntlBackslash', 'Space']) {
    await expect(kb.locator(`.key[data-code="${code}"]`)).toHaveCount(1);
  }
  expect(await kb.locator('.key').count()).toBeGreaterThan(55);
  // Fingerfarben sind ab Werk an
  await expect(kb.locator('.key[data-code="KeyA"]')).toHaveClass(/\bfinger\b/);
});

test('Navigation wechselt alle Ansichten', async ({ glut }) => {
  const { page } = glut;
  const views = [
    ['lessons', 'Lektionen'],
    ['game', 'Funkenregen'],
    ['stats', 'Statistik'],
    ['settings', 'Einstellungen'],
    ['home', 'Willkommen in der Schmiede'],
  ];
  for (const [view, heading] of views) {
    await nav(page, view);
    await expect(page.locator('#view h1').first()).toHaveText(heading);
    await expect(page.locator('nav button.active')).toHaveAttribute('data-view', view);
  }
});

test('Statistik ohne Daten zeigt Hinweise statt Fehlern', async ({ glut }) => {
  const { page } = glut;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await nav(page, 'stats');
  await expect(page.locator('#view')).toContainText('Achievements');
  await expect(page.locator('#view')).toContainText('Noch keine Punkte');
  expect(errors).toEqual([]);
});
