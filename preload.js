const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('platform', {
  os: process.platform,
  versions: { electron: process.versions.electron },
});

// Update-Prüfung (läuft im Hauptprozess, siehe main.js)
contextBridge.exposeInMainWorld('updates', {
  check: () => ipcRenderer.invoke('update:check'),
});