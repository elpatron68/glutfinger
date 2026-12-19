// Funkenregen und Bosskampf
const { test, expect, typeChars, pressKey, typeToEnd, seedLessons, nav } = require('./fixtures');

test('Funkenregen: Start mit Leertaste, ein getipptes Wort bringt Punkte', async ({ glut }) => {
  const { page } = glut;
  await nav(page, 'game');
  await expect(page.locator('#ov')).toBeVisible();
  await expect(page.locator('#gScore')).toHaveText('0');

  await pressKey(page, ' ');
  await expect(page.locator('#ov')).toHaveCount(0);

  const word = page.locator('#arena .word').first();
  await expect(word).toBeVisible();
  await typeChars(page, await word.textContent());
  await expect(page.locator('#gScore')).not.toHaveText('0');

  await pressKey(page, 'Escape');
  await expect(page.locator('#view h1').first()).toHaveText('Willkommen in der Schmiede');
});

test('Bosskampf: gesperrt bis Lektion 3, dann besiegbar', async ({ glut }) => {
  const { page } = glut;
  await nav(page, 'lessons');
  const boss = page.locator('.lesson[data-boss="0"]');
  await expect(boss).toHaveClass(/locked/);
  await expect(boss).toContainText('Schließ Lektion 3 ab');

  await seedLessons(page, 3);
  await nav(page, 'lessons');
  await expect(boss).not.toHaveClass(/locked/);
  await boss.click();
  await expect(page.locator('#bossArena')).toBeVisible();

  await typeToEnd(page);
  await expect(page.locator('#view h1').first()).toHaveText('Sieg!');
  await expect(page.locator('.card.bossWin')).toContainText('Erster Sieg');

  await nav(page, 'lessons');
  await expect(boss).toHaveClass(/beaten/);
  await expect(boss).toContainText('Besiegt (1×)');
});
