// Zusatzmodi: Code-Schmiede (Sonderzeichen) und eigene Texte
import { CHAR_MAP } from './layout.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const NAMES = ['user', 'data', 'list', 'item', 'config', 'value', 'result', 'count', 'node', 'key', 'map', 'path', 'index', 'name', 'opts', 'error'];
const FNS = ['load', 'parse', 'render', 'update', 'filter', 'merge', 'send', 'check', 'build', 'reset'];
const STR = ['ok', 'anvil', 'forge', 'hello', 'test', 'main', 'src', 'id'];
const n = () => Math.floor(Math.random() * 100);

// Stufen: jede führt neue Sonderzeichen ein, ältere bleiben drin.
export const CODE_LEVELS = [
  { id: 'brackets', title: 'Klammern', chars: '( ) [ ] { }', hint: '{ [ ] } liegen auf AltGr + 7 8 9 0' },
  { id: 'ops', title: 'Operatoren', chars: '= + - * / < > !', hint: '< > liegen links neben Y – kleiner Finger' },
  { id: 'punct', title: 'Trenner & Strings', chars: '; : , . " \' ` _', hint: 'Semikolon = Shift + Komma' },
  { id: 'altgr', title: 'AltGr-Zeichen', chars: '@ \\ | ~ €', hint: '@ = AltGr+Q, \\ = AltGr+ß, | = AltGr+<, ~ = AltGr++' },
  { id: 'misc', title: 'Alles gemischt', chars: '# $ % & ^ ? ° §', hint: 'Echte Code-Zeilen aus vielen Sprachen' },
];

const SNIPPETS = [
  // Stufe 0: Klammern
  [
    () => `${pick(FNS)}(${pick(NAMES)})`,
    () => `${pick(NAMES)}[${n()}]`,
    () => `{ ${pick(NAMES)} }`,
    () => `if (${pick(NAMES)}) { ${pick(FNS)}() }`,
    () => `[${n()}, ${n()}, ${n()}]`,
    () => `${pick(NAMES)}[${pick(NAMES)}](${pick(NAMES)})`,
  ],
  // Stufe 1: Operatoren
  [
    () => `let ${pick(NAMES)} = ${n()} + ${n()}`,
    () => `if (${pick(NAMES)} < ${n()}) { ${pick(NAMES)} = ${n()} }`,
    () => `${pick(NAMES)} >= ${n()} && ${pick(NAMES)} != ${n()}`,
    () => `const ${pick(NAMES)} = (a, b) => a * b - ${n()}`,
    () => `x = (${n()} / ${n()}) * ${n()}`,
    () => `while (!${pick(NAMES)}) { i++ }`,
  ],
  // Stufe 2: Trenner & Strings
  [
    () => `const ${pick(NAMES)} = "${pick(STR)}";`,
    () => `${pick(NAMES)}_${pick(NAMES)}: '${pick(STR)}',`,
    () => `print(f"{${pick(NAMES)}}");`,
    () => `log(\`${pick(STR)}: \${${pick(NAMES)}}\`);`,
    () => `for (let i = 0; i < ${pick(NAMES)}.length; i++) { ${pick(FNS)}(i); }`,
    () => `import { ${pick(FNS)} } from './${pick(STR)}.js';`,
  ],
  // Stufe 3: AltGr
  [
    () => `${pick(NAMES)} = ${pick(NAMES)} || ${pick(NAMES)};`,
    () => `@${pick(STR)}(${pick(NAMES)})`,
    () => `cd ~/${pick(STR)} && ls | grep ${pick(STR)}`,
    () => `"C:\\${pick(STR)}\\${pick(NAMES)}.txt"`,
    () => `mail: ${pick(STR)}@${pick(STR)}.de`,
    () => `if (a || !b) { return ~${pick(NAMES)}; }`,
    () => `preis = ${n()} €;`,
  ],
  // Stufe 4: gemischt
  [
    () => `#include <${pick(STR)}.h>`,
    () => `echo $${pick(NAMES).toUpperCase()} > /tmp/${pick(STR)}.log`,
    () => `x = ${n()} % ${n() + 1}; y = a ^ b;`,
    () => `${pick(NAMES)} = ${pick(NAMES)} ? ${pick(NAMES)} : null;`,
    () => `SELECT * FROM ${pick(NAMES)} WHERE id = ${n()};`,
    () => `<div class="${pick(STR)}">{${pick(NAMES)}}</div>`,
    () => `git commit -m "fix: ${pick(FNS)} ${pick(NAMES)}" && git push`,
    () => `def ${pick(FNS)}(self, ${pick(NAMES)}): return [x for x in ${pick(NAMES)} if x]`,
  ],
];

export function generateCodeText(level, length = 160) {
  const pool = SNIPPETS.slice(0, level + 1);
  const parts = [];
  let len = 0;
  while (len < length) {
    // Neueste Stufe bevorzugen
    const s = Math.random() < 0.6 ? pool[level] : pick(pool);
    const t = pick(s)();
    parts.push(t);
    len += t.length + 1;
  }
  return sanitize(parts.join(' '));
}

// ---------- Eigene Texte ----------
const REPLACE = {
  '„': '"', '“': '"', '”': '"', '«': '"', '»': '"', '‚': "'", '‘': "'", '’': "'",
  '–': '-', '—': '-', '…': '...', '\u00a0': ' ', 'ẞ': 'SS', '×': '*', '·': '.',
};

// Nur Zeichen behalten, die auf ISO-DE tippbar sind; Whitespace zu einzelnen Leerzeichen.
export function sanitize(text) {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    const c = REPLACE[ch] ?? ch;
    for (const x of c) {
      if (/\s/.test(x)) out += ' ';
      else if (CHAR_MAP.has(x)) out += x;
    }
  }
  return out.replace(/ {2,}/g, ' ').trim();
}

// Nächstes Stück (am Wortende geschnitten) ab Position pos.
export function chunkAt(text, pos, size = 260) {
  if (pos >= text.length) pos = 0;
  let end = Math.min(text.length, pos + size);
  if (end < text.length) {
    const sp = text.lastIndexOf(' ', end);
    if (sp > pos + size / 2) end = sp;
  }
  return { text: text.slice(pos, end).trim(), next: end >= text.length ? 0 : end + 1 };
}
