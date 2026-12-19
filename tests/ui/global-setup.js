// Läuft einmal vor allen UI-Tests: Das Laden von "electron" holt das Electron-Programm,
// falls es noch fehlt (seit Electron 45 nicht mehr bei npm install, sondern beim ersten Aufruf).
const fs = require('fs');

module.exports = async () => {
  const electronPath = require('electron');
  if (!fs.existsSync(electronPath)) throw new Error(`Electron fehlt: ${electronPath}`);
};
