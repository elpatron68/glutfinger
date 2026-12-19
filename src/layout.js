// ISO-DE Hauptblock der ANVIL (wie auf dem Foto), inkl. Fingerzuordnung.
// code = KeyboardEvent.code (physische Position, unabhängig vom OS-Layout)
// n = normal, s = mit Shift, a = mit AltGr, w = Breite in Einheiten (u)
// f = Finger: lp lr lm li | ri rm rr rp | th (Daumen)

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

export const ROWS = [
  [
    { code: 'Backquote', n: '^', s: '°', f: 'lp' },
    { code: 'Digit1', n: '1', s: '!', f: 'lp' },
    { code: 'Digit2', n: '2', s: '"', a: '²', f: 'lr' },
    { code: 'Digit3', n: '3', s: '§', a: '³', f: 'lm' },
    { code: 'Digit4', n: '4', s: '$', f: 'li' },
    { code: 'Digit5', n: '5', s: '%', f: 'li' },
    { code: 'Digit6', n: '6', s: '&', f: 'ri' },
    { code: 'Digit7', n: '7', s: '/', a: '{', f: 'ri' },
    { code: 'Digit8', n: '8', s: '(', a: '[', f: 'rm' },
    { code: 'Digit9', n: '9', s: ')', a: ']', f: 'rr' },
    { code: 'Digit0', n: '0', s: '=', a: '}', f: 'rp' },
    { code: 'Minus', n: 'ß', s: '?', a: '\\', f: 'rp' },
    { code: 'Equal', n: '´', s: '`', f: 'rp' },
    { code: 'Backspace', label: '⟵', w: 2, f: 'rp' },
  ],
  [
    { code: 'Tab', label: '⇥', w: 1.5, f: 'lp' },
    { code: 'KeyQ', n: 'q', s: 'Q', a: '@', f: 'lp' },
    { code: 'KeyW', n: 'w', s: 'W', f: 'lr' },
    { code: 'KeyE', n: 'e', s: 'E', a: '€', f: 'lm' },
    { code: 'KeyR', n: 'r', s: 'R', f: 'li' },
    { code: 'KeyT', n: 't', s: 'T', f: 'li' },
    { code: 'KeyY', n: 'z', s: 'Z', f: 'ri' },
    { code: 'KeyU', n: 'u', s: 'U', f: 'ri' },
    { code: 'KeyI', n: 'i', s: 'I', f: 'rm' },
    { code: 'KeyO', n: 'o', s: 'O', f: 'rr' },
    { code: 'KeyP', n: 'p', s: 'P', f: 'rp' },
    { code: 'BracketLeft', n: 'ü', s: 'Ü', f: 'rp' },
    { code: 'BracketRight', n: '+', s: '*', a: '~', f: 'rp' },
    { code: 'Enter', label: '↵', w: 1.5, f: 'rp', iso: true },
  ],
  [
    { code: 'CapsLock', label: '⇩', w: 1.75, f: 'lp' },
    { code: 'KeyA', n: 'a', s: 'A', f: 'lp', home: true },
    { code: 'KeyS', n: 's', s: 'S', f: 'lr', home: true },
    { code: 'KeyD', n: 'd', s: 'D', f: 'lm', home: true },
    { code: 'KeyF', n: 'f', s: 'F', f: 'li', home: true, bump: true },
    { code: 'KeyG', n: 'g', s: 'G', f: 'li' },
    { code: 'KeyH', n: 'h', s: 'H', f: 'ri' },
    { code: 'KeyJ', n: 'j', s: 'J', f: 'ri', home: true, bump: true },
    { code: 'KeyK', n: 'k', s: 'K', f: 'rm', home: true },
    { code: 'KeyL', n: 'l', s: 'L', f: 'rr', home: true },
    { code: 'Semicolon', n: 'ö', s: 'Ö', f: 'rp', home: true },
    { code: 'Quote', n: 'ä', s: 'Ä', f: 'rp' },
    { code: 'Backslash', n: '#', s: "'", f: 'rp' },
    { code: 'EnterLow', label: '', w: 1.25, f: 'rp', isoTail: true },
  ],
  [
    { code: 'ShiftLeft', label: '⇧', w: 1.25, f: 'lp' },
    { code: 'IntlBackslash', n: '<', s: '>', a: '|', f: 'lp' },
    { code: 'KeyZ', n: 'y', s: 'Y', f: 'lp' },
    { code: 'KeyX', n: 'x', s: 'X', f: 'lr' },
    { code: 'KeyC', n: 'c', s: 'C', f: 'lm' },
    { code: 'KeyV', n: 'v', s: 'V', f: 'li' },
    { code: 'KeyB', n: 'b', s: 'B', f: 'li' },
    { code: 'KeyN', n: 'n', s: 'N', f: 'ri' },
    { code: 'KeyM', n: 'm', s: 'M', a: 'µ', f: 'ri' },
    { code: 'Comma', n: ',', s: ';', f: 'rm' },
    { code: 'Period', n: '.', s: ':', f: 'rr' },
    { code: 'Slash', n: '-', s: '_', f: 'rp' },
    { code: 'ShiftRight', label: '⇧', w: 2.75, f: 'rp' },
  ],
  [
    { code: 'ControlLeft', label: '‹', w: 1.25, f: 'lp' },
    { code: 'MetaLeft', label: '◇', w: 1.25, f: 'th' },
    { code: 'AltLeft', label: '○', w: 1.25, f: 'th' },
    { code: 'Space', label: '', w: 6.25, f: 'th' },
    { code: 'AltRight', label: 'AltGr', w: 1.25, f: 'th' },
    { code: 'MetaRight', label: '◇', w: 1.25, f: 'th' },
    { code: 'ContextMenu', label: '≡', w: 1.25, f: 'th' },
    { code: 'ControlRight', label: '›', w: 1.25, f: 'rp' },
  ],
];

const LEFT = new Set(['lp', 'lr', 'lm', 'li']);

// Zeichen -> { code, shift: 'ShiftLeft'|'ShiftRight'|null, altgr: bool, f }
export const CHAR_MAP = (() => {
  const m = new Map();
  for (const row of ROWS) {
    for (const k of row) {
      if (k.n) m.set(k.n, { code: k.code, shift: null, altgr: false, f: k.f });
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
