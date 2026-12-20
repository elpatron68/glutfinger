// Glutfinger – Electron main process
const { app, BrowserWindow, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// --- Testbetrieb ---------------------------------------------------------------
// Die UI-Tests (tests/ui) starten die App mit einem eigenen, leeren Datenordner,
// damit dein echter Fortschritt weder gelesen noch verändert wird.
const TEST_USER_DATA = process.env.GLUTFINGER_USER_DATA;
if (TEST_USER_DATA) app.setPath('userData', TEST_USER_DATA);

// --- Nur eine Instanz ------------------------------------------------------------
// Startet man die App ein zweites Mal, beendet sich die neue Instanz sofort und die
// laufende kommt in den Vordergrund. Die Sperre hängt am Datenordner, deshalb muss
// sie nach setPath() stehen – so bekommt jeder UI-Test (eigener Datenordner) seine
// eigene Sperre und die Tests können weiter parallel laufen.
const IS_PRIMARY = app.requestSingleInstanceLock();
if (!IS_PRIMARY) app.quit();

app.on('second-instance', () => {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
});

// --- Datenübernahme nach der Umbenennung -------------------------------------
// Bis v0.1.1 hieß die App "ANVIL Trainer". Electron legt die Daten (localStorage,
// HID-Freigaben) in einem Ordner mit dem App-Namen ab. Beim ersten Start unter dem
// neuen Namen kopieren wir den alten Ordner, damit der Fortschritt erhalten bleibt.
// Die localStorage-Schlüssel ('anvil-trainer-v1' usw.) bleiben deshalb unverändert.
(function migrateUserData() {
  if (TEST_USER_DATA || !IS_PRIMARY) return;
  try {
    const target = app.getPath('userData');
    const legacy = path.join(app.getPath('appData'), 'ANVIL Trainer');
    if (legacy === target || !fs.existsSync(legacy)) return;
    if (fs.existsSync(path.join(target, 'Local Storage'))) return; // schon übernommen bzw. neu benutzt
    const skip = /^(Cache|Code Cache|GPUCache|DawnGraphiteCache|DawnWebGPUCache|GPUPersistentCache|GrShaderCache|ShaderCache)$/;
    fs.cpSync(legacy, target, {
      recursive: true,
      force: false,
      filter: (src) => !skip.test(path.basename(src)) || path.dirname(src) !== legacy,
    });
  } catch (err) {
    console.error('Datenübernahme aus "ANVIL Trainer" fehlgeschlagen:', err);
  }
})();

// --- Sprache (DE/EN) ---------------------------------------------------------
// Die App-Sprache wählt der Renderer (localStorage 'anvil-trainer-lang', siehe src/i18n.js).
// Für Dialoge des Hauptprozesses fragen wir sie dort ab; sonst gilt die Systemsprache.
const LANG_KEY = 'anvil-trainer-lang';
const tr = (lang, de, en) => (lang === 'en' ? en : de);

function systemLang() {
  return (app.getLocale() || '').toLowerCase().startsWith('de') ? 'de' : 'en';
}

async function uiLang(webContents) {
  try {
    if (webContents && !webContents.isDestroyed()) {
      const saved = await webContents.executeJavaScript(`localStorage.getItem(${JSON.stringify(LANG_KEY)})`, true);
      if (saved === 'de' || saved === 'en') return saved;
      // Kein gespeicherter Wert: wie im Renderer navigator.language verwenden.
      const nav = await webContents.executeJavaScript('navigator.language', true);
      if (typeof nav === 'string' && nav) return nav.toLowerCase().startsWith('de') ? 'de' : 'en';
    }
  } catch { /* Renderer nicht erreichbar – Systemsprache nehmen */ }
  return systemLang();
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1000,
    minHeight: 680,
    backgroundColor: '#0a0a0b',
    icon: path.join(__dirname, 'src', 'icon.png'), // Fenster/Taskleiste (v. a. Linux und npm start)
    title: 'Glutfinger',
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
    // callback muss genau einmal aufgerufen werden – auch wenn ein Dialog fehlschlägt.
    let done = false;
    const finish = (id) => { if (!done) { done = true; callback(id); } };
    try {
      const lang = await uiLang(win.webContents);
      const t = (de, en) => tr(lang, de, en);
      const list = details.deviceList || [];
      if (!list.length) {
        await dialog.showMessageBox(win, {
          type: 'info',
          title: t('Keine Geräte', 'No devices'),
          message: t('Es wurden keine HID-Geräte gefunden.', 'No HID devices were found.'),
          buttons: ['OK'],
        });
        return finish();
      }
      const hex = (n) => '0x' + Number(n).toString(16).padStart(4, '0');
      const label = (d) => `${d.name || t('Unbekannt', 'Unknown')}  (${hex(d.vendorId)}:${hex(d.productId)})`;
      // ANVIL-Kandidaten nach oben sortieren
      const sorted = [...list].sort((a, b) =>
        (/anvil|native/i.test(b.name || '') ? 1 : 0) - (/anvil|native/i.test(a.name || '') ? 1 : 0));
      const { response } = await dialog.showMessageBox(win, {
        type: 'question',
        title: t('Tastatur verbinden', 'Connect keyboard'),
        message: t('Welches Gerät ist deine ANVIL-Tastatur?', 'Which device is your ANVIL keyboard?'),
        detail: t('Eine Tastatur kann mehrfach erscheinen (mehrere Schnittstellen). Wähle im Zweifel einen Eintrag und schau dir die Geräteinfo an.',
          'A keyboard can appear more than once (multiple interfaces). If in doubt, pick one entry and check the device info.'),
        buttons: [...sorted.map(label), t('Abbrechen', 'Cancel')],
        cancelId: sorted.length,
        noLink: true,
      });
      finish(response < sorted.length ? sorted[response].deviceId : undefined);
    } catch (err) {
      console.error('select-hid-device:', err);
      finish();
    }
  });
  // Im Testbetrieb kein HID-Zugriff – die Tests sollen nie eine echte Tastatur ansteuern.
  ses.setPermissionCheckHandler((_wc, permission) => !TEST_USER_DATA && (permission === 'hid' || permission === 'usb'));
  ses.setDevicePermissionHandler((details) => !TEST_USER_DATA && details.deviceType === 'hid');

  // Open external links in the default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(() => {
  if (!IS_PRIMARY) return;
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
