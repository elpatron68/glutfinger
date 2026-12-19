// Zweisprachigkeit (Deutsch / Englisch).
// Texte stehen direkt im Code als Paar: tr('Zurück', 'Back') bzw. tr(`${n} Fehler`, `${n} errors`).
// Die Sprache steht pro Seitenaufruf fest – beim Umschalten lädt die App neu. Deshalb dürfen auch
// Datenlisten (Lektionen, Achievements, Bosse …) tr() schon beim Laden des Moduls auswerten.
const KEY = 'anvil-trainer-lang';

export const LANGS = { de: 'Deutsch', en: 'English' };

function detect() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved in LANGS) return saved;
  } catch { /* kein localStorage (z. B. Node) */ }
  const nav = (globalThis.navigator?.language || 'de').toLowerCase();
  return nav.startsWith('de') ? 'de' : 'en';
}

export const lang = detect();
export const locale = lang === 'de' ? 'de-DE' : 'en-US';

export const tr = (de, en) => (lang === 'en' ? en : de);

export function setLang(l) {
  if (!(l in LANGS) || l === lang) return;
  localStorage.setItem(KEY, l);
  location.reload();
}

/** Ganzzahl mit Tausendertrennzeichen der aktuellen Sprache */
export const fmt = (n) => n.toLocaleString(locale);
/** Dezimalzahl mit fester Nachkommastellenzahl (1,5 bzw. 1.5) */
export const dec = (n, digits = 1) => n.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** Datum kurz (19.12.2026 bzw. 12/19/2026) */
export const fmtDate = (d) => new Date(d).toLocaleDateString(locale);

if (globalThis.document) document.documentElement.lang = lang;
