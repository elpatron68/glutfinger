// Tastaturlayouts. Drei Dinge sind getrennt:
//  - Bauform (ISO oder ANSI): welche Tasten es gibt und wie sie aussehen
//  - Fingerzuordnung: hängt nur an der physischen Taste und gilt für alle Layouts
//  - Belegung: welches Zeichen das Layout auf welche Taste legt
// code = KeyboardEvent.code (physische Position, unabhängig vom OS-Layout)
// n = normal, s = mit Shift, a = mit AltGr, w = Breite in Einheiten (u)
// f = Finger: lp lr lm li | ri rm rr rp | th (Daumen)
//
// Layout und Bauform stehen pro Seitenaufruf fest – beim Umschalten lädt die App neu (wie bei der Sprache).

import { tr } from './i18n.js';

export const FINGERS = {
  lp: { name: tr('Linker kleiner Finger', 'Left pinky'), color: '#c4458a' },
  lr: { name: tr('Linker Ringfinger', 'Left ring finger'), color: '#7a5af5' },
  lm: { name: tr('Linker Mittelfinger', 'Left middle finger'), color: '#3b82f6' },
  li: { name: tr('Linker Zeigefinger', 'Left index finger'), color: '#22b07d' },
  ri: { name: tr('Rechter Zeigefinger', 'Right index finger'), color: '#a3c614' },
  rm: { name: tr('Rechter Mittelfinger', 'Right middle finger'), color: '#f0b429' },
  rr: { name: tr('Rechter Ringfinger', 'Right ring finger'), color: '#f07b29' },
  rp: { name: tr('Rechter kleiner Finger', 'Right pinky'), color: '#e5484d' },
  th: { name: tr('Daumen', 'Thumb'), color: '#8a8f98' },
};

// ---------- Fingerzuordnung (physisch) ----------
const FINGER = {
  Backquote: 'lp', Digit1: 'lp', Digit2: 'lr', Digit3: 'lm', Digit4: 'li', Digit5: 'li', Digit6: 'ri',
  Digit7: 'ri', Digit8: 'rm', Digit9: 'rr', Digit0: 'rp', Minus: 'rp', Equal: 'rp', Backspace: 'rp',
  Tab: 'lp', KeyQ: 'lp', KeyW: 'lr', KeyE: 'lm', KeyR: 'li', KeyT: 'li', KeyY: 'ri', KeyU: 'ri',
  KeyI: 'rm', KeyO: 'rr', KeyP: 'rp', BracketLeft: 'rp', BracketRight: 'rp', Backslash: 'rp', Enter: 'rp', EnterLow: 'rp',
  CapsLock: 'lp', KeyA: 'lp', KeyS: 'lr', KeyD: 'lm', KeyF: 'li', KeyG: 'li', KeyH: 'ri', KeyJ: 'ri',
  KeyK: 'rm', KeyL: 'rr', Semicolon: 'rp', Quote: 'rp',
  ShiftLeft: 'lp', IntlBackslash: 'lp', KeyZ: 'lp', KeyX: 'lr', KeyC: 'lm', KeyV: 'li', KeyB: 'li',
  KeyN: 'ri', KeyM: 'ri', Comma: 'rm', Period: 'rr', Slash: 'rp', ShiftRight: 'rp',
  ControlLeft: 'lp', MetaLeft: 'th', AltLeft: 'th', Space: 'th', AltRight: 'th', MetaRight: 'th', ContextMenu: 'th', ControlRight: 'rp',
};

// ---------- Bauformen ----------
const NUM = 'Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal'.split(' ');
const TOP = 'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight'.split(' ');
const HOME = 'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote'.split(' ');
const LOW = 'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash'.split(' ');
const BOTTOM = [['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['Space', 6.25],
  ['AltRight', 1.25], ['MetaRight', 1.25], ['ContextMenu', 1.25], ['ControlRight', 1.25]];

export const GEOMETRIES = {
  iso: {
    name: 'ISO',
    rows: [
      [...NUM, ['Backspace', 2]],
      [['Tab', 1.5], ...TOP, ['Enter', 1.5, 'iso']],
      [['CapsLock', 1.75], ...HOME, 'Backslash', ['EnterLow', 1.25, 'isoTail']],
      [['ShiftLeft', 1.25], 'IntlBackslash', ...LOW, ['ShiftRight', 2.75]],
      BOTTOM,
    ],
  },
  ansi: {
    name: 'ANSI',
    rows: [
      [...NUM, ['Backspace', 2]],
      [['Tab', 1.5], ...TOP, ['Backslash', 1.5]],
      [['CapsLock', 1.75], ...HOME, ['Enter', 2.25]],
      [['ShiftLeft', 2.25], ...LOW, ['ShiftRight', 2.75]],
      BOTTOM,
    ],
  },
};

const LABELS = {
  Backspace: '⟵', Tab: '⇥', Enter: '↵', EnterLow: '', CapsLock: '⇩', ShiftLeft: '⇧', ShiftRight: '⇧',
  ControlLeft: '‹', MetaLeft: '◇', AltLeft: '○', Space: '', MetaRight: '◇', ContextMenu: '≡', ControlRight: '›',
};

// ---------- Belegungen ----------
// Vier Zeilen pro Ebene, Zeichen in dieser Tastenreihenfolge:
const CHAR_ROWS = [NUM, TOP, [...HOME, 'Backslash'], ['IntlBackslash', ...LOW]];

function keys(normal, shifted, altgr = {}) {
  const out = {};
  CHAR_ROWS.forEach((codes, r) => {
    const n = [...normal[r]], s = [...shifted[r]];
    if (n.length !== codes.length || s.length !== codes.length) {
      throw new Error(`Layout-Zeile ${r + 1}: ${n.length}/${s.length} Zeichen, erwartet ${codes.length}`);
    }
    codes.forEach((code, i) => { out[code] = { n: n[i], s: s[i] }; });
  });
  for (const [code, a] of Object.entries(altgr)) out[code].a = a;
  return out;
}

// Zeilen der US-Belegung, auf der Colemak und Dvorak aufbauen
const US_NUM = ['`1234567890-=', '~!@#$%^&*()_+'];

export const LAYOUTS = {
  de: {
    name: tr('Deutsch (DE/AT)', 'German (DE/AT)'), geometry: 'iso',
    keys: keys(['^1234567890ß´', 'qwertzuiopü+', 'asdfghjklöä#', '<yxcvbnm,.-'],
      ['°!"§$%&/()=?`', 'QWERTZUIOPÜ*', "ASDFGHJKLÖÄ'", '>YXCVBNM;:_'],
      { Digit2: '²', Digit3: '³', Digit7: '{', Digit8: '[', Digit9: ']', Digit0: '}', Minus: '\\',
        KeyQ: '@', KeyE: '€', BracketRight: '~', IntlBackslash: '|', KeyM: 'µ' }),
  },
  ch: {
    name: tr('Schweiz (Deutsch)', 'Swiss German'), geometry: 'iso',
    keys: keys(["§1234567890'^", 'qwertzuiopü¨', 'asdfghjklöä$', '<yxcvbnm,.-'],
      ['°+"*ç%&/()=?`', 'QWERTZUIOPè!', 'ASDFGHJKLéà£', '>YXCVBNM;:_'],
      { Digit1: '¦', Digit2: '@', Digit3: '#', Digit6: '¬', Digit7: '|', Digit8: '¢', Minus: '´', Equal: '~',
        KeyE: '€', BracketLeft: '[', BracketRight: ']', Quote: '{', Backslash: '}', IntlBackslash: '\\' }),
  },
  uk: {
    name: tr('Englisch (UK)', 'English (UK)'), geometry: 'iso',
    keys: keys(['`1234567890-=', 'qwertyuiop[]', "asdfghjkl;'#", '\\zxcvbnm,./'],
      ['¬!"£$%^&*()_+', 'QWERTYUIOP{}', 'ASDFGHJKL:@~', '|ZXCVBNM<>?'],
      { Backquote: '¦', Digit4: '€', KeyE: 'é', KeyU: 'ú', KeyI: 'í', KeyO: 'ó', KeyA: 'á' }),
  },
  us: {
    name: tr('Englisch (US)', 'English (US)'), geometry: 'ansi',
    keys: keys([US_NUM[0], 'qwertyuiop[]', "asdfghjkl;'\\", '\\zxcvbnm,./'],
      [US_NUM[1], 'QWERTYUIOP{}', 'ASDFGHJKL:"|', '|ZXCVBNM<>?']),
  },
  colemak: {
    name: 'Colemak', geometry: 'ansi',
    keys: keys([US_NUM[0], 'qwfpgjluy;[]', "arstdhneio'\\", '\\zxcvbkm,./'],
      [US_NUM[1], 'QWFPGJLUY:{}', 'ARSTDHNEIO"|', '|ZXCVBKM<>?']),
  },
  dvorak: {
    name: 'Dvorak', geometry: 'ansi',
    keys: keys(['`1234567890[]', "',.pyfgcrl/=", 'aoeuidhtns-\\', '\\;qjkxbmwvz'],
      ['~!@#$%^&*(){}', '"<>PYFGCRL?+', 'AOEUIDHTNS_|', '|:QJKXBMWVZ']),
  },
};

// ---------- Auswahl ----------
const LAYOUT_KEY = 'glutfinger-layout';
const GEO_KEY = 'glutfinger-geometry';
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

/** Vorschlag ohne gespeicherte Wahl und ohne Erkennung: nach der Systemsprache */
function fallbackLayout() {
  const nav = (globalThis.navigator?.language || 'de').toLowerCase();
  if (nav === 'de-ch') return 'ch';
  if (nav.startsWith('de')) return 'de';
  if (nav === 'en-gb') return 'uk';
  return 'us';
}

const savedLayout = read(LAYOUT_KEY);
/** true, wenn der Nutzer (oder die Erkennung) schon ein Layout gespeichert hat */
export const layoutChosen = savedLayout in LAYOUTS;
export const layoutId = layoutChosen ? savedLayout : fallbackLayout();
export const LAYOUT = LAYOUTS[layoutId];

const savedGeo = read(GEO_KEY);
/** 'auto' (Bauform des Layouts), 'iso' oder 'ansi' */
export const geometryPref = savedGeo in GEOMETRIES ? savedGeo : 'auto';
export const geometryId = geometryPref === 'auto' ? LAYOUT.geometry : geometryPref;

export function setLayout(id, reload = true) {
  if (!(id in LAYOUTS)) return;
  localStorage.setItem(LAYOUT_KEY, id);
  if (reload) location.reload();
}
export function setGeometry(g) {
  if (g === geometryPref) return;
  if (g in GEOMETRIES) localStorage.setItem(GEO_KEY, g); else localStorage.removeItem(GEO_KEY);
  location.reload();
}

// ---------- Tastatur für die aktuelle Wahl ----------
const hasAltGr = Object.values(LAYOUT.keys).some((k) => k.a);

export const ROWS = GEOMETRIES[geometryId].rows.map((row) => row.map((entry) => {
  const [code, w, shape] = Array.isArray(entry) ? entry : [entry];
  const k = { code, f: FINGER[code] };
  if (w) k.w = w;
  if (shape) k[shape] = true;
  if (code === 'KeyF' || code === 'KeyJ') k.bump = true;
  const chars = LAYOUT.keys[code];
  if (chars) Object.assign(k, chars);
  else k.label = code === 'AltRight' ? (hasAltGr ? 'AltGr' : '○') : LABELS[code];
  return k;
}));

const LEFT = new Set(['lp', 'lr', 'lm', 'li']);

// Zeichen -> { code, shift: 'ShiftLeft'|'ShiftRight'|null, altgr: bool, f }
// Nur Tasten, die es in der gewählten Bauform gibt. Liegt ein Zeichen doppelt, gewinnt die erste Taste.
export const CHAR_MAP = (() => {
  const m = new Map();
  for (const row of ROWS) {
    for (const k of row) {
      if (k.n && !m.has(k.n)) m.set(k.n, { code: k.code, shift: null, altgr: false, f: k.f });
      if (k.s && !m.has(k.s)) {
        // Shift immer mit der Gegenhand
        const shift = LEFT.has(k.f) ? 'ShiftRight' : 'ShiftLeft';
        m.set(k.s, { code: k.code, shift, altgr: false, f: k.f });
      }
      if (k.a && !m.has(k.a)) m.set(k.a, { code: k.code, shift: null, altgr: true, f: k.f });
    }
  }
  m.set(' ', { code: 'Space', shift: null, altgr: false, f: 'th' });
  m.set('\n', { code: 'Enter', shift: null, altgr: false, f: 'rp' });
  return m;
})();

export const KEY_BY_CODE = new Map(ROWS.flat().map((k) => [k.code, k]));

/** Beschriftung einer Taste, wie sie auf der Tastatur steht (Buchstaben groß) */
export function keyCap(code) {
  const k = KEY_BY_CODE.get(code);
  if (!k) return code;
  if (!k.n) return k.label || code;
  return k.n !== 'ß' && /\p{L}/u.test(k.n) ? k.n.toUpperCase() : k.n;
}

/** Wie man ein Zeichen tippt, z. B. "AltGr + 8" oder "⇧ + 1"; null, wenn es nicht tippbar ist */
export function keyCombo(ch) {
  const t = CHAR_MAP.get(ch);
  if (!t) return null;
  return (t.altgr ? 'AltGr + ' : t.shift ? '⇧ + ' : '') + keyCap(t.code);
}

// ---------- Texte an das Layout anpassen ----------
// Was das Layout nicht kennt, wird umschrieben (ä → ae, ß → ss, é → e …) oder entfernt.
const TRANSLIT = { ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss', ẞ: 'SS', '€': 'EUR', '£': 'GBP', æ: 'ae', œ: 'oe', ø: 'o' };

export function adaptText(text) {
  let out = '';
  for (const ch of text) {
    if (CHAR_MAP.has(ch) || /\s/.test(ch)) { out += ch; continue; }
    const alt = TRANSLIT[ch] ?? ch.normalize('NFD').replace(/\p{M}/gu, '');
    for (const x of alt) if (CHAR_MAP.has(x)) out += x;
  }
  return out;
}

// ---------- Erkennung ----------
/**
 * Welches Layout passt zu einer Belegung (code -> Zeichen ohne Shift)? null, wenn keins sicher passt.
 * Die Taste neben der linken Shift-Taste zählt nicht: Auf ANSI-Tastaturen fehlt sie.
 */
export function matchLayout(map) {
  let best = null, bestScore = 0;
  for (const [id, L] of Object.entries(LAYOUTS)) {
    let hit = 0, total = 0;
    for (const [code, k] of Object.entries(L.keys)) {
      if (code === 'IntlBackslash') continue;
      const v = map.get(code);
      if (v == null) continue;
      total++;
      if (v === k.n) hit++;
    }
    const score = total >= 30 ? hit / total : 0;
    if (score > bestScore) { best = id; bestScore = score; }
  }
  return bestScore >= 0.9 ? best : null;
}

/** Layout des Betriebssystems über die Keyboard-Map-API (Electron/Chromium); null, wenn nicht ermittelbar */
export async function detectLayout() {
  try {
    const map = await navigator.keyboard?.getLayoutMap?.();
    return map?.size ? matchLayout(map) : null;
  } catch {
    return null;
  }
}
