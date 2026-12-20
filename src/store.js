// Fortschritt, XP, Ränge, Achievements – persistent in localStorage
import { tr } from './i18n.js';
import { CHAR_MAP } from './layout.js';

const KEY = 'anvil-trainer-v1';

export const RANKS = [
  { xp: 0, name: tr('Lehrling', 'Apprentice') },
  { xp: 500, name: tr('Funkenschläger', 'Spark Striker') },
  { xp: 1500, name: tr('Geselle', 'Journeyman') },
  { xp: 4000, name: tr('Schmied', 'Smith') },
  { xp: 9000, name: tr('Waffenschmied', 'Weaponsmith') },
  { xp: 18000, name: tr('Meisterschmied', 'Master Smith') },
  { xp: 35000, name: tr('Legende der Esse', 'Legend of the Forge') },
];

export const ACHIEVEMENTS = [
  { id: 'first', icon: '🔥', title: tr('Erster Funke', 'First Spark'), desc: tr('Erste Lektion abgeschlossen', 'Completed your first lesson') },
  { id: 'perfect', icon: '💎', title: tr('Makellos', 'Flawless'), desc: tr('Eine Runde mit 100 % Genauigkeit', 'A round with 100 % accuracy') },
  { id: 'wpm20', icon: '⚡', title: tr('Warmgelaufen', 'Warmed Up'), desc: tr('20 WPM erreicht', 'Reached 20 WPM') },
  { id: 'wpm40', icon: '🚀', title: tr('Glühendes Eisen', 'Glowing Iron'), desc: tr('40 WPM erreicht', 'Reached 40 WPM') },
  { id: 'wpm60', icon: '☄️', title: tr('Damaszener', 'Damascus Steel'), desc: tr('60 WPM erreicht', 'Reached 60 WPM') },
  { id: 'combo50', icon: '🔗', title: tr('Kettenreaktion', 'Chain Reaction'), desc: tr('50 Zeichen ohne Fehler', '50 characters without a mistake') },
  { id: 'combo200', icon: '⛓️', title: tr('Unzerbrechlich', 'Unbreakable'), desc: tr('200 Zeichen ohne Fehler', '200 characters without a mistake') },
  { id: 'streak3', icon: '📅', title: tr('Dranbleiber', 'Keeping At It'), desc: tr('3 Tage in Folge geübt', 'Practiced 3 days in a row') },
  { id: 'streak7', icon: '🗓️', title: tr('Eiserne Routine', 'Iron Routine'), desc: tr('7 Tage in Folge geübt', 'Practiced 7 days in a row') },
  { id: 'home', icon: '🏠', title: tr('Zuhause', 'At Home'), desc: tr('Grundreihe gemeistert (3 Sterne)', 'Mastered the home row (3 stars)') },
  { id: 'allstars', icon: '⭐', title: tr('Sternenschmied', 'Star Smith'), desc: tr('Alle Lektionen mit 3 Sternen', 'All lessons with 3 stars') },
  { id: 'game500', icon: '🎯', title: tr('Funkenfänger', 'Spark Catcher'), desc: tr('500 Punkte im Funkenregen', '500 points in Spark Rain') },
  { id: 'ghost', icon: '👻', title: tr('Über den eigenen Schatten', 'Beyond Your Shadow'), desc: tr('Den eigenen Geist geschlagen', 'Beat your own ghost') },
  { id: 'score5k', icon: '🏅', title: tr('Gut geschmiedet', 'Well Forged'), desc: tr('5.000 Punkte in einer Runde', '5,000 points in one round') },
  { id: 'score10k', icon: '🏆', title: tr('Meisterstück', 'Masterpiece'), desc: tr('10.000 Punkte in einer Runde', '10,000 points in one round') },
  { id: 'boss1', icon: '⚔️', title: tr('Bossbezwinger', 'Boss Breaker'), desc: tr('Den ersten Boss besiegt', 'Defeated your first boss') },
  { id: 'flawless', icon: '🛡️', title: tr('Ohne Kratzer', 'Not a Scratch'), desc: tr('Einen Boss ohne Lebensverlust besiegt', 'Defeated a boss without losing health') },
  { id: 'bossAll', icon: '👑', title: tr('Herr der Esse', 'Lord of the Forge'), desc: tr('Alle fünf Bosse besiegt', 'Defeated all five bosses') },
];

// Einträge pro Bestenliste
export const HIGHSCORE_MAX = 10;

const today = () => new Date().toISOString().slice(0, 10);

function defaults() {
  return {
    xp: 0,
    lessons: {}, // id -> { stars, bestWpm, bestAcc }
    keyStats: {}, // char -> { hits, misses, totalMs }
    history: [], // { date, wpm, acc, mode }
    achievements: {},
    streak: { last: null, count: 0 },
    gameHigh: 0,
    settings: { led: true, fingerColors: true, sound: true, dailyGoal: 10, ghost: true, updateCheck: true },
    minutesToday: { date: today(), ms: 0 },
    keyDaily: {}, // 'YYYY-MM-DD' -> { char: [hits, misses, totalMs] }
    customTexts: [], // { id, title, text, pos }
    code: {}, // levelIdx -> { bestWpm, bestAcc }
    scores: {}, // Modus -> [{ score, wpm, acc, combo, date }] absteigend, max. HIGHSCORE_MAX
    bosses: {}, // Boss-ID -> { wins, tries, bestMs, bestHp }
    ghosts: {}, // Modus -> { score, len, t: [ms je getipptem Zeichen] } – Zeitverlauf der besten Runde
  };
}

export const store = {
  data: (() => {
    try { return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return defaults(); }
  })(),
  save() { localStorage.setItem(KEY, JSON.stringify(this.data)); },
  reset() { this.data = defaults(); this.save(); },

  rank() {
    let r = RANKS[0], next = null;
    for (let i = 0; i < RANKS.length; i++) if (this.data.xp >= RANKS[i].xp) { r = RANKS[i]; next = RANKS[i + 1] || null; }
    const level = RANKS.indexOf(r) + 1;
    const pct = next ? (this.data.xp - r.xp) / (next.xp - r.xp) : 1;
    return { ...r, level, next, pct };
  },

  recordKey(ch, ok, ms) {
    const k = (this.data.keyStats[ch.toLowerCase()] ||= { hits: 0, misses: 0, totalMs: 0 });
    if (ok) { k.hits++; if (ms && ms < 3000) k.totalMs += ms; } else k.misses++;
    // Tagesverlauf pro Taste
    const day = (this.data.keyDaily[today()] ||= {});
    const d = (day[ch.toLowerCase()] ||= [0, 0, 0]);
    if (ok) { d[0]++; if (ms && ms < 3000) d[2] += ms; } else d[1]++;
  },

  // Verlauf einer Taste: [{ date, err (0..1), avg (ms), n }]
  keyHistory(ch) {
    return Object.keys(this.data.keyDaily).sort().map((date) => {
      const d = this.data.keyDaily[date][ch];
      if (!d || d[0] + d[1] < 3) return null;
      return { date, err: d[1] / (d[0] + d[1]), avg: d[0] ? d[2] / d[0] : 0, n: d[0] + d[1] };
    }).filter(Boolean);
  },

  // Tasten mit Tagesverlauf, nach Häufigkeit sortiert
  trackedKeys() {
    const tot = {};
    for (const day of Object.values(this.data.keyDaily))
      for (const [c, d] of Object.entries(day)) if (c.trim()) tot[c] = (tot[c] || 0) + d[0] + d[1];
    return Object.keys(tot).sort((a, b) => tot[b] - tot[a]);
  },

  // Nur Zeichen, die das aktuelle Layout hat – der Fortschritt gilt für alle Layouts gemeinsam
  weakChars(n = 6) {
    return Object.entries(this.data.keyStats)
      .filter(([c, s]) => c.trim() && CHAR_MAP.has(c) && s.hits + s.misses >= 8)
      .map(([c, s]) => ({ c, err: s.misses / (s.hits + s.misses), avg: s.totalMs / Math.max(1, s.hits) }))
      .filter((x) => x.err > 0.03 || x.avg > 450)
      .sort((a, b) => b.err * 3 + b.avg / 1000 - (a.err * 3 + a.avg / 1000))
      .slice(0, n)
      .map((x) => x.c);
  },

  touchStreak(ms) {
    const t = today();
    const s = this.data.streak;
    if (s.last !== t) {
      const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      s.count = s.last === y ? s.count + 1 : 1;
      s.last = t;
    }
    if (this.data.minutesToday.date !== t) this.data.minutesToday = { date: t, ms: 0 };
    // Tagesverlauf auf 180 Tage begrenzen
    const days = Object.keys(this.data.keyDaily).sort();
    for (const old of days.slice(0, Math.max(0, days.length - 180))) delete this.data.keyDaily[old];
    this.data.minutesToday.ms += ms;
  },

  // Trägt eine Runde in die Bestenliste ein. Liefert den Platz (1 = Bestwert) oder 0, wenn sie nicht hineinkommt.
  addScore(mode, entry, timeline) {
    const list = (this.data.scores ||= {})[mode] ||= [];
    list.push(entry);
    list.sort((a, b) => b.score - a.score);
    list.length = Math.min(list.length, HIGHSCORE_MAX);
    const place = list.indexOf(entry) + 1;
    // Geist = Zeitverlauf der schnellsten Runde dieses Modus (geringste Zeit pro Zeichen).
    // Gemessen wird das Tempo, nicht die Punkte, weil die Texte unterschiedlich lang sind.
    if (timeline?.length >= 10) {
      const pace = timeline[timeline.length - 1] / timeline.length;
      const g = (this.data.ghosts ||= {})[mode];
      const gPace = g ? g.t[g.t.length - 1] / g.len : Infinity;
      if (pace < gPace) this.data.ghosts[mode] = { wpm: entry.wpm, len: timeline.length, t: timeline };
    }
    return place;
  },

  ghost(mode) { return this.data.ghosts?.[mode] || null; },

  unlock(id) {
    if (this.data.achievements[id]) return null;
    this.data.achievements[id] = Date.now();
    return ACHIEVEMENTS.find((a) => a.id === id);
  },
};
