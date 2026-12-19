// UI-Tests: Playwright startet die echte Electron-App und bedient sie (siehe tests/ui).
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests/ui',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  // Jeder Test startet eine eigene App-Instanz; zwei gleichzeitig halten auch schwache CI-Rechner aus.
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  outputDir: 'test-results',
  // Electron lädt sein Programm erst beim ersten Aufruf herunter. Das passiert hier einmal vorab,
  // sonst laden beide Worker gleichzeitig und einer startet die halb geschriebene Datei (ETXTBSY).
  globalSetup: require.resolve('./tests/ui/global-setup.js'),
});
