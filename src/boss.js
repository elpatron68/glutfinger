// Bosskämpfe: Nach jedem Block von drei Lektionen wartet ein Boss.
// Er benutzt die Zeichen bis zur letzten Lektion des Blocks (after = Lektionsindex).
//   hp  – Lebenspunkte des Bosses
//   wpm – Angriffstempo: so schnell musst du ein Wort tippen, um seinen Angriff zu parieren
//   dmg – Schaden eines Angriffs, der dich trifft
import { tr } from './i18n.js';

export const BOSSES = [
  { id: 'golem',  after: 2,  icon: '🪨', name: tr('Schlackegolem', 'Slag Golem'), hp: 220, wpm: 12, dmg: 12, desc: tr('Langsam und schwer – ein guter erster Gegner.', 'Slow and heavy – a good first opponent.') },
  { id: 'wurm',   after: 5,  icon: '🐍', name: tr('Glutwurm', 'Ember Wyrm'), hp: 280, wpm: 16, dmg: 14, desc: tr('Windet sich durch die obere Reihe.', 'Winds its way through the top row.') },
  { id: 'ritter', after: 8,  icon: '🛡️', name: tr('Rostritter', 'Rust Knight'), hp: 340, wpm: 20, dmg: 16, desc: tr('Gut gepanzert, schlägt im Takt zu.', 'Heavily armored, strikes in rhythm.') },
  { id: 'drache', after: 11, icon: '🐉', name: tr('Aschedrache', 'Ash Dragon'), hp: 400, wpm: 25, dmg: 18, desc: tr('Speit Großbuchstaben und Zahlen.', 'Breathes capitals and numbers.') },
  { id: 'meister', after: 14, icon: '👑', name: tr('Der Eiserne Meister', 'The Iron Master'), hp: 460, wpm: 30, dmg: 20, desc: tr('Der letzte Prüfstein der Esse.', 'The final trial of the forge.') },
];

export const PLAYER_HP = 100;
export const MISS_DMG = 4;        // Schaden für dich bei einem Tippfehler
export const PARRY_BONUS = 2;     // Zusatzschaden, wenn du ein Wort vor dem Angriff fertig hast
export const RAGE_AT = 0.5;       // ab diesem Anteil Rest-HP wird der Boss wütend …
export const RAGE_SPEED = 0.85;   // … und greift um diesen Faktor schneller an

// Schaden pro richtigem Zeichen: steigt alle 30 Zeichen Combo um 1, höchstens 3
export const hitDamage = (combo) => 1 + Math.min(2, Math.floor(combo / 30));

// Zeit (ms), die du für ein Wort samt Leerzeichen hast, bevor der Angriff trifft
export function attackTime(boss, chars, raging) {
  const perChar = 60000 / (boss.wpm * 5);
  return Math.round((400 + chars * perChar) * (raging ? RAGE_SPEED : 1));
}

// Grenzen des Worts, in dem Position i liegt: [start, end) inklusive folgendem Leerzeichen
export function wordAt(text, i) {
  const start = text.lastIndexOf(' ', i - 1) + 1;
  const sp = text.indexOf(' ', i);
  return [start, sp < 0 ? text.length : sp + 1];
}
