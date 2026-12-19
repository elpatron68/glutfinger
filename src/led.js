// LED-Schicht: Die App beschreibt nur "welche Taste in welcher Farbe".
// Treiber setzen das um – virtuell (Bildschirm) und optional per WebHID auf der echten Tastatur.
//
// Die ANVIL Native 75 MX (QMK/VIA, Raw HID Usage-Page 0xFF60) hat einen eigenen Kanal 0
// mit einer RGB-Farbe pro Taste. Das Protokoll stammt aus einem Mitschnitt von ANVIL Forge.
// Der HidDriver merkt sich die Originalfarbe jeder Taste, die er verändert, und stellt sie
// beim Ausschalten oder Schließen wieder her.
import { tr } from './i18n.js';

export class LedController {
  constructor() {
    this.drivers = [];
    this.state = new Map(); // code -> color
  }
  addDriver(d) { this.drivers.push(d); }
  set(map) {
    this.state = new Map(map);
    for (const d of this.drivers) d.render(this.state);
  }
  clear() { this.set([]); }
  flash(codes, color, ms = 180) {
    const tmp = new Map(this.state);
    for (const c of codes) tmp.set(c, color);
    for (const d of this.drivers) d.render(tmp);
    setTimeout(() => { for (const d of this.drivers) d.render(this.state); }, ms);
  }
}

/** Spiegelt LED-Zustand auf die Bildschirmtastatur. */
export class VirtualDriver {
  constructor(root) { this.root = root; }
  render(state) {
    this.root.querySelectorAll('.key').forEach((el) => {
      const code = el.dataset.code === 'EnterLow' ? 'Enter' : el.dataset.code;
      const c = state.get(code);
      if (c) { el.style.setProperty('--led', c); el.classList.add('lit'); }
      else { el.classList.remove('lit'); el.style.removeProperty('--led'); }
    });
  }
}

const ANVIL_VID = 0x7470, ANVIL_PID = 0x0002; // Native 75 MX

/** WebHID-Treiber für die ANVIL Native 75 MX. */
export class HidDriver {
  constructor() {
    this.device = null; this.devices = []; this.enabled = false; this.log = [];
    this.stats = { renders: 0, sent: 0, errors: 0 };
    this.orig = new Map();  // LED -> Originalfarbe [r,g,b]
    this.origBri = new Map(); // LED -> ursprüngliche Helligkeit der Taste (Kennung 3)
    this.shown = new Map(); // LED -> von uns gesetzte Farbe
    this.wanted = null; this.lastState = null; this.lastError = null;
  }

  get supported() { return 'hid' in navigator; }

  async connect() {
    if (!this.supported) throw new Error(tr('WebHID wird nicht unterstützt', 'WebHID is not supported'));
    const picked = await navigator.hid.requestDevice({ filters: [] });
    if (!picked.length) throw new Error(tr('Kein Gerät gewählt', 'No device selected'));
    return this._use(picked);
  }

  /** Beim Start: bereits freigegebene ANVIL-Tastatur ohne Auswahldialog verbinden. */
  async autoConnect() {
    if (!this.supported || this.device) return null;
    const known = (await navigator.hid.getDevices()).filter((d) => d.vendorId === ANVIL_VID && d.productId === ANVIL_PID);
    if (!known.length) return null;
    return this._use(known);
  }

  get autoOn() { return localStorage.getItem('anvil.ledOn') === '1'; }
  set autoOn(v) { localStorage.setItem('anvil.ledOn', v ? '1' : '0'); }

  async _use(picked) {
    const { vendorId, productId } = picked[0];
    // Ein physisches Gerät kann mehrere Schnittstellen haben – alle einsammeln.
    const all = [...picked, ...(await navigator.hid.getDevices())]
      .filter((d) => d.vendorId === vendorId && d.productId === productId);
    this.devices = [...new Set(all)];
    for (const d of this.devices) {
      try { if (!d.opened) await d.open(); } catch (err) { d._openError = err.message; }
      if (d._listening) continue;
      d._listening = true;
      d.addEventListener('inputreport', (e) => {
        this.log.push({ dir: 'in', id: e.reportId, data: [...new Uint8Array(e.data.buffer)] });
        if (this.log.length > 200) this.log.shift();
      });
    }
    // Steuerkanal bevorzugen: herstellerspezifische Usage-Page (>= 0xFF00) oder Output-Reports.
    const score = (d) => Math.max(0, ...d.collections.map((c) =>
      (c.usagePage >= 0xff00 ? 2 : 0) + (c.outputReports.length || c.featureReports.length ? 1 : 0)));
    this.device = [...this.devices].sort((a, b) => score(b) - score(a))[0];
    return this.info();
  }

  info() {
    if (!this.device) return null;
    const hex = (n) => '0x' + n.toString(16).padStart(4, '0');
    const one = (d, i) => ({
      interface: i + 1,
      active: d === this.device,
      opened: d.opened,
      ...(d._openError ? { openError: d._openError } : {}),
      collections: d.collections.map((c) => ({
        usagePage: hex(c.usagePage), usage: hex(c.usage),
        outputReports: c.outputReports.map((r) => r.reportId),
        inputReports: c.inputReports.map((r) => r.reportId),
        featureReports: c.featureReports.map((r) => r.reportId),
      })),
    });
    const d = this.device;
    return {
      name: d.productName,
      vendorId: hex(d.vendorId),
      productId: hex(d.productId),
      interfaces: this.devices.map(one),
    };
  }

  /** Raw-HID-Anfrage (QMK/VIA): 32 Byte an Report 0, wartet auf Antwort mit gleichem Befehlsbyte. */
  async request(bytes, timeout = 600) {
    const d = this.device;
    if (!d) throw new Error(tr('Nicht verbunden', 'Not connected'));
    const buf = new Uint8Array(32); buf.set(bytes);
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { d.removeEventListener('inputreport', on); reject(new Error(tr('Keine Antwort', 'No response'))); }, timeout);
      const on = (e) => {
        const r = [...new Uint8Array(e.data.buffer)];
        if (r[0] !== bytes[0] && r[0] !== 0xff) return;
        clearTimeout(t); d.removeEventListener('inputreport', on); resolve(r);
      };
      d.addEventListener('inputreport', on);
      this.log.push({ dir: 'out', id: 0, data: [...buf] });
      if (this.log.length > 200) this.log.shift();
      d.sendReport(0, buf).catch((err) => { clearTimeout(t); d.removeEventListener('inputreport', on); reject(err); });
    });
  }

  // ---------------------------------------------------------------------------
  // Einzeltasten-Steuerung (aus dem ANVIL-Forge-Mitschnitt abgeleitet)
  //   07 00 02 <LED> R G B   Farbe einer Taste setzen (echtes RGB)
  //   08 00 02 <LED>         Farbe einer Taste lesen
  //   07 00 01 01            "Tastenfarben aktiv" – sendet Forge nach jeder Änderung
  //   09 00 / 09 03          Speichern (Dauerspeicher) – nur wenn nötig, siehe keyTest()
  // ---------------------------------------------------------------------------

  /** Wie Änderungen sichtbar werden: 'none' | 'apply' | 'save'. Wird durch den Tastentest ermittelt. */
  get commit() { return localStorage.getItem('anvil.ledCommit') || 'apply'; }
  set commit(v) { localStorage.setItem('anvil.ledCommit', v); }

  async _cmd(bytes) {
    const r = await this.request(bytes);
    this.stats.sent++;
    if (r[0] === 0xff) throw new Error(tr('Befehl nicht unterstützt: ', 'Command not supported: ') + hex(bytes));
    return r;
  }

  /** Ursprüngliche Farbe einer Taste (einmal gelesen, dann gemerkt). */
  async _orig(idx) {
    if (!this.orig.has(idx)) {
      const r = await this._cmd([0x08, 0, 2, idx]);
      this.orig.set(idx, r.slice(4, 7));
      // Kennung 3 = Helligkeit dieser einzelnen Taste (Forge: ff = voll). Steht sie auf 0,
      // bleibt die Taste dunkel, egal welche Farbe gesetzt wird.
      try { this.origBri.set(idx, (await this._cmd([0x08, 0, 3, idx]))[4]); } catch { this.origBri.set(idx, 0xff); }
    }
    return this.orig.get(idx);
  }

  /** Setzt die Farbe; dunkle Tasten werden dafür vorübergehend auf volle Helligkeit gestellt. */
  async _write(idx, rgb) {
    const bri = this.origBri.get(idx) ?? 0xff;
    const isOrig = rgb === this.orig.get(idx);
    if (bri < 0x40) await this._cmd([0x07, 0, 3, idx, isOrig ? bri : 0xff]);
    await this._cmd([0x07, 0, 2, idx, ...rgb]);
  }

  async _commit(mode = this.commit) {
    if (mode === 'apply' || mode === 'save') await this._cmd([0x07, 0, 1, 1]);
    if (mode === 'save') { await this._cmd([0x09, 0, 0]); await this._cmd([0x09, 3, 0]); }
  }

  /** Liest nur aus (ändert nichts). */
  async probe() {
    const out = {};
    try { const r = await this.request([0x01]); out.protokoll = (r[1] << 8) | r[2]; } catch (err) { out.protokoll = err.message; }
    out.kanal3 = {};
    for (const [name, id] of [['helligkeit', 1], ['effekt', 2], ['tempo', 3], ['farbe', 4]]) {
      try { out.kanal3[name] = hex((await this.request([0x08, 3, id])).slice(3, 5)); } catch (err) { out.kanal3[name] = err.message; }
    }
    try { out.tastenfarbenAktiv = (await this.request([0x08, 0, 1])).slice(3, 4)[0]; } catch (err) { out.tastenfarbenAktiv = err.message; }
    out.tasteA = {};
    for (const [name, id] of [['farbeRGB', 2], ['helligkeit', 3], ['modus', 4], ['wert5', 5]]) {
      try { out.tasteA[name] = hex((await this.request([0x08, 0, id, LED_INDEX.get('KeyA')])).slice(4, 7)); } catch (err) { out.tasteA[name] = err.message; }
    }
    out.tastenHelligkeit = {};
    for (const code of ['Escape', 'F13', 'PageUp', 'CapsLock', 'ShiftLeft', 'KeyA', 'KeyW']) {
      try { out.tastenHelligkeit[code] = (await this.request([0x08, 0, 3, LED_INDEX.get(code)]))[4]; } catch (err) { out.tastenHelligkeit[code] = err.message; }
    }
    out.uebertragung = this.commit;
    return out;
  }

  // --- Live-Ausgabe -------------------------------------------------------------

  render(state) {
    this.lastState = state;
    this.stats.renders++;
    if (!this.enabled || !this.device) return;
    const want = new Map();
    for (const [code, color] of state) {
      const idx = LED_INDEX.get(code === 'EnterLow' ? 'Enter' : code);
      const rgb = hexToRgb(color);
      if (idx !== undefined && rgb) want.set(idx, rgb);
    }
    this.wanted = want;
    this._pump();
  }

  /** Sendet immer nur den neuesten Wunsch; Anfragen laufen nie parallel. */
  async _pump() {
    if (this._busy) return;
    this._busy = true;
    try {
      while (this.wanted && !sameMap(this.wanted, this.shown)) {
        const want = this.wanted;
        await this._sync(want);
      }
    } catch (err) { this.lastError = err.message; this.stats.errors++; this.wanted = null; }
    finally { this._busy = false; }
  }

  async _sync(want) {
    let changed = false;
    for (const [idx] of this.shown) {
      if (!want.has(idx)) { await this._write(idx, await this._orig(idx)); this.shown.delete(idx); changed = true; }
    }
    for (const [idx, rgb] of want) {
      const cur = this.shown.get(idx);
      if (cur && cur.join() === rgb.join()) continue;
      await this._orig(idx);
      await this._write(idx, rgb);
      this.shown.set(idx, rgb);
      changed = true;
    }
    if (changed) await this._commit();
  }

  /** Ursprüngliche Beleuchtung wiederherstellen. */
  async restore() {
    this.wanted = new Map();
    while (this._busy) await new Promise((r) => setTimeout(r, 20));
    await this._pump();
  }

  /** Für das Schließen der App: Befehle sofort senden, ohne auf Antworten zu warten. */
  restoreNow() {
    const d = this.device;
    if (!d || !this.shown.size) return;
    const send = (b) => { const buf = new Uint8Array(32); buf.set(b); d.sendReport(0, buf).catch(() => {}); };
    for (const [idx] of this.shown) {
      const o = this.orig.get(idx); if (o) send([0x07, 0, 2, idx, ...o]);
      const b = this.origBri.get(idx); if (b !== undefined && b < 0x40) send([0x07, 0, 3, idx, b]);
    }
    const mode = this.commit;
    if (mode !== 'none') send([0x07, 0, 1, 1]);
    if (mode === 'save') { send([0x09, 0, 0]); send([0x09, 3, 0]); }
    this.shown.clear();
  }

  async setEnabled(on) {
    this.enabled = on;
    if (!on) { await this.restore(); return; }
    if (this.lastState) this.render(this.lastState);
  }

  status() {
    return {
      verbunden: !!this.device, ausgabe: this.enabled, uebertragung: this.commit,
      leuchtendeTasten: [...this.shown.keys()].map((i) => LED_ORDER[i]),
      gemerkteOriginalfarben: this.orig.size,
      ...this.stats, fehler: this.lastError || '–',
    };
  }

  rawLog(n = 30) {
    return this.log.slice(-n).map((e) => `${e.dir === 'out' ? '→' : '←'} ${hex(e.data.slice(0, 8))}`).join('\n');
  }

  // --- Tests ----------------------------------------------------------------------

  /**
   * Findet heraus, was die Tastatur braucht, damit eine neue Tastenfarbe sichtbar wird.
   * ask(text) muss true/false liefern (z. B. window.confirm).
   */
  async keyTest(ask, say = () => {}) {
    const wasOn = this.enabled; await this.setEnabled(false);
    const idx = LED_INDEX.get('KeyA');
    const orig = await this._orig(idx);
    const wait = () => new Promise((r) => setTimeout(r, 1200));
    let found = null, saved = false;
    try {
      say(tr('Schritt 1: Farbe von A auf Blau gesetzt …', 'Step 1: set the colour of A to blue …'));
      await this._write(idx, [0, 0, 255]); await wait();
      if (ask(tr('Schritt 1 von 3\n\nLeuchtet die Taste A jetzt BLAU?', 'Step 1 of 3\n\nIs the A key glowing BLUE now?'))) found = 'none';
      if (!found) {
        say(tr('Schritt 2: zusätzlich „Tastenfarben aktiv“ gesendet …', 'Step 2: additionally sent “key colours active” …'));
        await this._commit('apply'); await wait();
        if (ask(tr('Schritt 2 von 3\n\nLeuchtet die Taste A jetzt BLAU?', 'Step 2 of 3\n\nIs the A key glowing BLUE now?'))) found = 'apply';
      }
      if (!found && ask(tr('Schritt 3 von 3\n\nJetzt würde ich wie ANVIL Forge „Speichern“ senden. ' +
          'Dabei schreibt die Tastatur in ihren Dauerspeicher. Das verschleißt den Speicher, wenn es bei jedem Tastendruck passiert.\n\nTrotzdem einmal ausprobieren?',
          'Step 3 of 3\n\nNext I would send “Save” like ANVIL Forge does. ' +
          'This makes the keyboard write to its permanent memory, which wears the memory out if it happens on every keystroke.\n\nTry it once anyway?'))) {
        saved = true;
        await this._commit('save'); await wait();
        if (ask(tr('Leuchtet die Taste A jetzt BLAU?', 'Is the A key glowing BLUE now?'))) found = 'save';
      }
    } finally {
      await this._write(idx, orig);
      await this._commit(saved ? 'save' : 'apply');
    }
    if (found) this.commit = found;
    await this.setEnabled(wasOn);
    const text = {
      none: tr('Ergebnis: Die Farbe wird sofort übernommen. Es ist kein Zusatzbefehl nötig.',
        'Result: the colour is applied immediately. No extra command is needed.'),
      apply: tr('Ergebnis: Die Farbe erscheint, wenn danach „Tastenfarben aktiv“ (07 00 01 01) gesendet wird. Das wird jetzt so verwendet.',
        'Result: the colour appears once “key colours active” (07 00 01 01) is sent afterwards. This method will be used from now on.'),
      save: tr('Ergebnis: Die Farbe erscheint nur nach „Speichern“. Die Live-Ausgabe würde dann bei jedem Tastendruck den Dauerspeicher beschreiben. Bitte gib mir Bescheid, bevor du sie dauerhaft so nutzt.',
        'Result: the colour only appears after “Save”. Live output would then write to the permanent memory on every keystroke. Please let me know before you use it like this permanently.'),
    }[found] || tr('Ergebnis: In keinem Schritt wurde A blau. Bitte schick mir die Rohdaten unten.',
      'Result: A did not turn blue in any step. Please send me the raw data below.');
    return tr(`${text}\nTaste A ist wieder auf ${hex(orig)} gesetzt.\n\nRohdaten:\n${this.rawLog(12)}`,
      `${text}\nKey A has been set back to ${hex(orig)}.\n\nRaw data:\n${this.rawLog(12)}`);
  }

  /** Lauflicht: jede LED-Nummer leuchtet nacheinander weiß; say() zeigt, welche Taste erwartet wird. */
  async walkTest(say, from = 0, to = LED_ORDER.length - 1, ms = 700) {
    const wasOn = this.enabled; await this.setEnabled(false);
    this.enabled = true; this.lastError = null;
    try {
      for (let i = from; i <= to; i++) {
        say(tr(`LED ${i} von ${LED_ORDER.length - 1} – erwartet: ${LED_ORDER[i]}`, `LED ${i} of ${LED_ORDER.length - 1} – expected: ${LED_ORDER[i]}`));
        this.wanted = new Map([[i, [255, 255, 255]]]);
        await this._pump();
        if (this.lastError) throw new Error(this.lastError);
        await new Promise((r) => setTimeout(r, ms));
      }
    } finally {
      this.enabled = wasOn;
      await this.restore();
      if (wasOn && this.lastState) this.render(this.lastState);
    }
    return tr('Lauflicht fertig. Notiere die LED-Nummern, bei denen eine andere Taste (oder keine) geleuchtet hat.',
      'Chaser test finished. Note the LED numbers where a different key (or none) lit up.');
  }

  /** Prüft die Zuordnung: Esc, F, J und Pfeil rechts leuchten 4 s lang weiß. */
  async mapTest() {
    const wasOn = this.enabled; await this.setEnabled(false);
    const codes = ['Escape', 'KeyF', 'KeyJ', 'ArrowRight'];
    this.enabled = true;
    this.render(new Map(codes.map((c) => [c, '#ffffff'])));
    while (this._busy) await new Promise((r) => setTimeout(r, 20));
    await new Promise((r) => setTimeout(r, 4000));
    this.enabled = wasOn;
    await this.restore();
    if (wasOn && this.lastState) this.render(this.lastState);
    return tr('Sollten weiß geleuchtet haben: Esc, F, J, Pfeil rechts.\nWenn andere Tasten geleuchtet haben, sag mir welche.',
      'These should have lit up white: Esc, F, J, Right arrow.\nIf other keys lit up, tell me which ones.');
  }
}

// --- Hilfsfunktionen ---------------------------------------------------------------

function hex(a) { return [...a].map((b) => b.toString(16).padStart(2, '0')).join(' '); }

function hexToRgb(c) {
  const m = /^#?([0-9a-f]{6})$/i.exec(c || '');
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function sameMap(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) { const w = b.get(k); if (!w || w.join() !== v.join()) return false; }
  return true;
}

/**
 * LED-Reihenfolge der Native 75 MX (85 LEDs), Zeile für Zeile von links nach rechts.
 * Abgeleitet aus Matrix (Forge-Mitschnitt) und Beobachtung "Taste A = LED 47".
 */
export const LED_ORDER = [
  'Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'F13', 'PrintScreen', 'Delete',
  'Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', 'Backspace', 'PageUp',
  'Tab', 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', 'Enter', 'PageDown',
  'CapsLock', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash', 'Home',
  'ShiftLeft', 'IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', 'ShiftRight', 'ArrowUp', 'End',
  'ControlLeft', 'MetaLeft', 'AltLeft', 'Space', 'AltRight', 'Fn', 'ControlRight', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
];
export const LED_INDEX = new Map(LED_ORDER.map((c, i) => [c, i]));
