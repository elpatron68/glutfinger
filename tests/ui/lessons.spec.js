// Lektionen: Tippen, Fehler, Ergebnis, Freischalten, Geist und Speichern
const { test, expect, typeChars, pressKey, remainingText, typeToEnd, codeForChar, nav } = require('./fixtures');

async function openLesson(page, i) {
  await nav(page, 'lessons');
  await page.locator(`.lesson[data-i="${i}"]`).click();
  await expect(page.locator('#typing span.cur')).toHaveCount(1);
}

test('nur die erste Lektion ist anfangs offen', async ({ glut }) => {
  const { page } = glut;
  await nav(page, 'lessons');
  await expect(page.locator('.lesson[data-i="0"]')).not.toHaveClass(/locked/);
  await expect(page.locator('.lesson[data-i="1"]')).toHaveClass(/locked/);
  // Klick auf eine gesperrte Lektion startet nichts
  await page.locator('.lesson[data-i="1"]').click();
  await expect(page.locator('#typing')).toHaveCount(0);
});

test('die nächste Taste leuchtet und der Fingerhinweis erscheint', async ({ glut }) => {
  const { page } = glut;
  await openLesson(page, 0);
  const next = (await remainingText(page))[0];
  const code = await codeForChar(page, next);
  expect(code).not.toBeNull();
  await expect(page.locator(`#keyboard .key[data-code="${code}"]`)).toHaveClass(/\blit\b/);
  await expect(page.locator('#fingerHint')).not.toHaveText('');
});

test('Tippfehler werden markiert und kosten Genauigkeit und Combo', async ({ glut }) => {
  const { page } = glut;
  await openLesson(page, 0);
  const text = await remainingText(page);
  await typeChars(page, text.slice(0, 3));
  await expect(page.locator('#hCombo')).toHaveText('×3');
  await typeChars(page, 'q'); // kommt in Lektion 1 nicht vor
  // Die Schreibmarke bleibt stehen, Combo und Genauigkeit fallen sofort
  await expect(page.locator('#hCombo')).toHaveText('×0');
  await expect(page.locator('#hAcc')).not.toHaveText('100 %');
  expect(await remainingText(page)).toBe(text.slice(3));
  // Nach dem richtigen Zeichen ist die Stelle rot markiert
  await typeChars(page, text[3]);
  await expect(page.locator('#typing span.err')).toHaveCount(1);
  await expect(page.locator('#hCombo')).toHaveText('×1');
  // Esc bricht ab und führt zurück zur Lektionsübersicht
  await pressKey(page, 'Escape');
  await expect(page.locator('#view h1').first()).toHaveText('Lektionen');
});

test('Lektion 1 fehlerfrei: Ergebnis, Punkte, nächste Lektion frei', async ({ glut }) => {
  const { page } = glut;
  await openLesson(page, 0);
  await typeToEnd(page);

  await expect(page.locator('#view h2').first()).toHaveText('Ergebnis');
  await expect(page.locator('.card.stat .v').nth(1)).toHaveText('100 %');
  await expect(page.locator('.card.score')).toContainText('Erster Eintrag');
  await expect(page.locator('#next')).toBeVisible();

  await nav(page, 'lessons');
  await expect(page.locator('.lesson[data-i="0"]')).toContainText('Best:');
  await expect(page.locator('.lesson[data-i="1"]')).not.toHaveClass(/locked/);
});

test('ab der zweiten Runde läuft der Geist mit', async ({ glut }) => {
  const { page } = glut;
  await openLesson(page, 0);
  await expect(page.locator('#hGhost')).toHaveCount(0);
  await typeToEnd(page);

  await page.locator('#again').click();
  await expect(page.locator('#hGhost')).toBeVisible();
  await typeToEnd(page);
  await expect(page.locator('.card.score')).toContainText(/Geist/);
  // Zwei Einträge in der Bestenliste
  await expect(page.locator('.card.score table tr')).toHaveCount(3);
});

test('Fortschritt bleibt nach einem Neustart erhalten', async ({ glut }) => {
  let page = glut.page;
  await openLesson(page, 0);
  await typeToEnd(page);
  await expect(page.locator('#view h2').first()).toHaveText('Ergebnis');

  page = await glut.restart();
  await nav(page, 'lessons');
  await expect(page.locator('.lesson[data-i="0"]')).toContainText('Best:');
  await expect(page.locator('.lesson[data-i="1"]')).not.toHaveClass(/locked/);
  await nav(page, 'stats');
  await expect(page.locator('#view table.hs')).toContainText('1.');
});

test('eigener Text wird bereinigt und lässt sich tippen', async ({ glut }) => {
  const { page } = glut;
  await nav(page, 'lessons');
  await page.locator('#ctTitle').fill('Zitat');
  await page.locator('#ctText').fill('Er sagte „Hallo“ – und ging … weiter.');
  await page.locator('#ctAdd').click();

  const card = page.locator('.lesson[data-custom]');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('Zitat');
  await card.click();

  // Typografische Zeichen sind in tippbare umgewandelt
  const text = await remainingText(page);
  expect(text).toContain('"Hallo"');
  expect(text).not.toMatch(/[„“–…]/);
  await typeToEnd(page);
  await expect(page.locator('#view h2').first()).toHaveText('Ergebnis');
});
