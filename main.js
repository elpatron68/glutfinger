// ANVIL Trainer – Electron main process
const { app, BrowserWindow, dialog, shell } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1000,
    minHeight: 680,
    backgroundColor: '#0a0a0b',
    title: 'ANVIL Trainer',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // --- WebHID: allow the renderer to talk to the keyboard (LED support) ---
  const ses = win.webContents.session;
  // Electron hat keinen eingebauten HID-Auswahldialog – wir zeigen eine Liste
  // aller Geräte und lassen den Nutzer wählen (nie automatisch das erste nehmen).
  ses.on('select-hid-device', async (event, details, callback) => {
    event.preventDefault();
    const list = details.deviceList || [];
    if (!list.length) {
      await dialog.showMessageBox(win, { type: 'info', title: 'Keine Geräte', message: 'Es wurden keine HID-Geräte gefunden.' });
      return callback();
    }
    const hex = (n) => '0x' + Number(n).toString(16).padStart(4, '0');
    const label = (d) => `${d.name || 'Unbekannt'}  (${hex(d.vendorId)}:${hex(d.productId)})`;
    // ANVIL-Kandidaten nach oben sortieren
    const sorted = [...list].sort((a, b) =>
      (/anvil|native/i.test(b.name || '') ? 1 : 0) - (/anvil|native/i.test(a.name || '') ? 1 : 0));
    const { response } = await dialog.showMessageBox(win, {
      type: 'question',
      title: 'Tastatur verbinden',
      message: 'Welches Gerät ist deine ANVIL-Tastatur?',
      detail: 'Eine Tastatur kann mehrfach erscheinen (mehrere Schnittstellen). Wähle im Zweifel einen Eintrag und schau dir die Geräteinfo an.',
      buttons: [...sorted.map(label), 'Abbrechen'],
      cancelId: sorted.length,
      noLink: true,
    });
    callback(response < sorted.length ? sorted[response].deviceId : undefined);
  });
  ses.setPermissionCheckHandler((_wc, permission) => permission === 'hid' || permission === 'usb');
  ses.setDevicePermissionHandler((details) => details.deviceType === 'hid');

  // Open external links in the default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
