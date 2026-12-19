const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('platform', {
  os: process.platform,
  versions: { electron: process.versions.electron },
});
