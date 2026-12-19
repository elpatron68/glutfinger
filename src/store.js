// Fortschritt, XP, Ränge, Achievements – persistent in localStorage
const KEY = 'anvil-trainer-v1';

export const RANKS = [
  { xp: 0, name: 'Lehrling' },
  { xp: 500, name: 'Funkenschläger' },
  { xp: 1500, name: 'Geselle' },
  { xp: 4000, name: 'Schmied' },
  { xp: 9000, name: 'Waffenschmied' },
  { xp: 18000, name: 'Meisterschmied' },
  { xp: 35000, name: 'Legende der Esse' },
];

export const ACHIEVEMENTS = [
  { id: 'first', icon: '🔥', title: 'Erster Funke', desc: 'Erste Lektion abgeschlossen' },
  { id: 'perfect', icon: '💎', title: 'Makellos', desc: 'Eine Runde mit 100 % Genauigkeit' },
  { id: 'wpm20', icon: '⚡', title: 'Warmgelaufen', desc: '20 WPM erreicht' },
  { id: 'wpm40', icon: '🚀', title: 'Glühendes Eisen', desc: '40 WPM erreicht' },
  { id: 'wpm60', icon: '☄️', title: 'Damaszener', desc: '60 WPM erreicht' },
  { id: 'combo50', icon: '🔗', title: 'Kettenreaktion', desc: '50 Zeichen ohne Fehler' },
  { id: 'combo200', icon: '⛓️', title: 'Unzerbrechlich', desc: '200 Zeichen ohne Fehler' },
  { id: 'streak3', icon: '📅', title: 'Dranbleiber', desc: '3 Tage in Folge geübt' },
  { id: 'streak7', icon: '🗓️', title: 'Eiserne Routine', desc: '7 Tage in Folge geübt' },
  { id: 'home', icon: '🏠', title: 'Zuhause', desc: 'Grundreihe gemeistert (3 Sterne)' },
  { id: 'allstars', icon: '⭐', title: 'Sternenschmied', desc: 'Alle Lektionen mit 3 Sternen' },
  { id: 'game500', icon: '🎯', title: 'Funkenfänger', desc: '500 Punkte im Funkenregen' },
  { id: 'ghost', icon: '👻', title: 'Über den eigenen Schatten', desc: 'Den eigenen Geist geschlagen' },
  { id: 'score5k', icon: '🏅', title: 'Gut geschmiedet', desc: '5.000 Punkte in einer Runde' },
  { id: 'score10k', icon: '🏆', title: 'Meisterstück', desc: '10.000 Punkte in einer Runde' },
  { id: 'boss1', icon: '⚔️', title: 'Bossbezwinger', desc: 'Den ersten Boss besiegt' },
  { id: 'flawless', icon: '🛡️', title: 'Ohne Kratzer', desc: 'Einen Boss ohne Lebensverlust besiegt' },
  { id: 'bossAll', icon: '👑', title: 'Herr der Esse', desc: 'Alle fünf Bosse besiegt' },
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
    settings: { led: true, fingerColors: true, sound: true, dailyGoal: 10, ghost: true },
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

  weakChars(n = 6) {
    return Object.entries(this.data.keyStats)
      .filter(([c, s]) => c.trim() && s.hits + s.misses >= 8)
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
