import { ROWS, FINGERS, CHAR_MAP, KEY_BY_CODE, LAYOUTS, LAYOUT, layoutId, layoutChosen, setLayout, GEOMETRIES, geometryPref, setGeometry, detectLayout, keyCap } from './layout.js';
import { LESSONS, generateText, generateWeakText, gameWords } from './lessons.js';
import { store, ACHIEVEMENTS } from './store.js';
import { LedController, VirtualDriver, HidDriver } from './led.js';
import { CODE_LEVELS, generateCodeText, sanitize, chunkAt } from './extras.js';
import { BOSSES, PLAYER_HP, MISS_DMG, PARRY_BONUS, RAGE_AT, hitDamage, attackTime, wordAt } from './boss.js';
import { lang, LANGS, setLang, textLangPref, setTextLang, tr, fmt, dec, fmtDate } from './i18n.js';

const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');
const kbEl = $('#keyboard');
const kbWrap = $('#kbwrap');
const fingerHint = $('#fingerHint');

// App-Name mit Untertitel (Fenstertitel und Tooltip am Logo)
const APP_TITLE = 'Glutfinger – ' + tr('Der 10-Finger-Trainer aus der Schmiede', 'The forge-fired touch-typing trainer');
document.title = APP_TITLE;
$('.brand').title = APP_TITLE;

// Navigation (index.html enthält den deutschen Text nur als Fallback)
const NAV_LABELS = { home: tr('Schmiede', 'Forge'), lessons: tr('Lektionen', 'Lessons'), game: tr('Funkenregen', 'Spark Rain'), stats: tr('Statistik', 'Stats'), settings: tr('Einstellungen', 'Settings') };
document.querySelectorAll('nav button[data-view]').forEach((b) => { if (NAV_LABELS[b.dataset.view]) b.textContent = NAV_LABELS[b.dataset.view]; });

/** <option>-Liste aus { wert: beschriftung } */
const options = (entries, selected) => Object.entries(entries)
  .map(([k, n]) => `<option value="${k}" ${k === selected ? 'selected' : ''}>${n}</option>`).join('');

// ---------- Tastatur ----------
// Grundreihe, wie sie auf den Tasten steht (A S D F – J K L Ö auf QWERTZ)
const HOME_L = ['KeyA', 'KeyS', 'KeyD', 'KeyF'].map(keyCap).join(' ');
const HOME_R = ['KeyJ', 'KeyK', 'KeyL', 'Semicolon'].map(keyCap).join(' ');

function renderKeyboard() {
  kbEl.innerHTML = ROWS.map((row) => `<div class="krow">${row.map((k) => {
    const cls = ['key', k.bump && 'bump', k.iso && 'iso', k.isoTail && 'isoTail'].filter(Boolean).join(' ');
    const main = k.label ?? (k.n !== 'ß' && /\p{L}/u.test(k.n) ? k.n.toUpperCase() : k.n);
    const sub = k.s && !/\p{L}/u.test(k.n) ? `<span class="s">${k.s}</span>` : '';
    const alt = k.a ? `<span class="a">${k.a}</span>` : '';
    return `<div class="${cls}" data-code="${k.code}" style="--w:${k.w || 1};--fc:${FINGERS[k.f].color}">${main}${sub}${alt}</div>`;
  }).join('')}</div>`).join('');
  applyFingerColors();
}
function applyFingerColors() {
  kbEl.querySelectorAll('.key').forEach((el) => el.classList.toggle('finger', store.data.settings.fingerColors));
}
const keyEl = (code) => kbEl.querySelector(`[data-code="${code}"]`);

// ---------- LEDs ----------
const leds = new LedController();
leds.addDriver(new VirtualDriver(kbEl));
const hid = new HidDriver();
leds.addDriver(hid);
window.addEventListener('beforeunload', () => { hid.restoreNow(); });
// Bereits freigegebene Tastatur automatisch verbinden und die Ausgabe wie zuletzt einschalten.
hid.autoConnect()
  .then((info) => { if (info && hid.autoOn) return hid.setEnabled(true); })
  .catch((err) => { hid.lastError = tr('Autoverbindung: ', 'Auto-connect: ') + err.message; });
navigator.hid?.addEventListener('disconnect', (e) => {
  if (hid.devices.includes(e.device)) { hid.enabled = false; hid.device = null; hid.devices = []; hid.shown.clear(); }
});

function showTarget(ch) {
  if (ch == null) { leds.clear(); fingerHint.textContent = ''; return; }
  const t = CHAR_MAP.get(ch);
  if (!t) { leds.clear(); fingerHint.textContent = ''; return; }
  const color = FINGERS[t.f].color;
  const m = [];
  if (store.data.settings.led) {
    m.push([t.code, color]);
    if (t.shift) m.push([t.shift, FINGERS[t.shift === 'ShiftLeft' ? 'lp' : 'rp'].color]);
    if (t.altgr) m.push(['AltRight', FINGERS.th.color]);
  }
  leds.set(m);
  let hint = FINGERS[t.f].name;
  if (t.shift) hint += t.shift === 'ShiftLeft' ? tr(' + linke Shift-Taste', ' + left Shift') : tr(' + rechte Shift-Taste', ' + right Shift');
  if (t.altgr) hint += ' + AltGr';
  fingerHint.textContent = hint;
}

// ---------- Sound ----------
let audio;
function beep(freq, dur = 0.05, vol = 0.04) {
  if (!store.data.settings.sound) return;
  audio ||= new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq; o.type = 'triangle';
  g.gain.value = vol; g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
}

// ---------- Toasts ----------
function toast(title, text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<b>${title}</b>${text}`;
  const box = $('#toasts');
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), 4200);
}
// ------------------------------------------------------------------ Updates
const UPDATE_KEY = 'glutfinger-update-check'; // Zeitpunkt der letzten automatischen Prüfung
async function checkForUpdate() {
  if (!window.updates) throw new Error(tr('nicht verfügbar', 'not available'));
  return window.updates.check();
}
function showUpdateNotice(r) {
  const el = document.createElement('div');
  el.className = 'toast update';
  el.innerHTML = `<b>${tr('Neue Version verfügbar', 'New version available')}</b>${tr(`Glutfinger ${esc(r.latest)} ist erschienen (installiert: ${esc(r.current)}).`, `Glutfinger ${esc(r.latest)} is out (installed: ${esc(r.current)}).`)}
    <div class="row" style="margin-top:8px"><a class="btn" href="${esc(r.url)}" target="_blank">${tr('Herunterladen', 'Download')}</a><button class="btn ghost">${tr('Später', 'Later')}</button></div>`;
  el.querySelector('button').onclick = () => el.remove();
  el.querySelector('a').addEventListener('click', () => el.remove());
  $('#toasts').appendChild(el);
}
// Höchstens einmal am Tag, still im Hintergrund – Fehler (z. B. offline) werden ignoriert.
async function autoUpdateCheck() {
  if (store.data.settings.updateCheck === false) return;
  const last = +localStorage.getItem(UPDATE_KEY) || 0;
  if (Date.now() - last < 24 * 3600 * 1000) return;
  try {
    const r = await checkForUpdate();
    if (r.offline) return;
    localStorage.setItem(UPDATE_KEY, String(Date.now()));
    if (r.newer) showUpdateNotice(r);
  } catch { /* nächster Versuch beim nächsten Start */ }
}

function unlock(id) {
  const a = store.unlock(id);
  if (a) { toast(tr('Achievement freigeschaltet', 'Achievement unlocked'), `${a.icon} ${a.title}`); beep(880, 0.15, 0.05); }
}

function renderRank() {
  const r = store.rank();
  $('#rankchip').innerHTML = `Lvl ${r.level} · <b>${r.name}</b> · ${store.data.xp} XP
    <div class="bar"><i style="width:${(r.pct * 100).toFixed(1)}%"></i></div>`;
}

const htmlChar = (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c;

// ---------- Tastenereignisse ----------
// Tote Tasten (^ ´ `) liefern e.key === 'Dead' – über Position auflösen.
function charFromEvent(e) {
  if (e.key === 'Dead') {
    const k = KEY_BY_CODE.get(e.code);
    if (k) return e.shiftKey ? k.s : k.n;
  }
  if (e.key === 'Enter') return '\n';
  return e.key.length === 1 ? e.key : null;
}
function flashPressed(code) {
  const el = keyEl(code);
  if (!el) return;
  el.classList.add('pressed');
  setTimeout(() => el.classList.remove('pressed'), 90);
}

// Passt das Layout des Systems nicht zur Einstellung, kommen andere Zeichen an als erwartet.
// Nach einigen Abweichungen gibt es einen Hinweis (einmal pro Start).
const layoutCheck = { ok: 0, off: 0, warned: false };
function checkLayout(e) {
  if (layoutCheck.warned || e.ctrlKey || e.altKey || e.metaKey || e.key.length !== 1) return;
  const k = KEY_BY_CODE.get(e.code);
  if (!k?.n || !/\p{L}/u.test(e.key)) return;
  if (e.key.toLowerCase() === k.n.toLowerCase() || e.key === k.s) layoutCheck.ok++;
  else layoutCheck.off++;
  if (layoutCheck.off >= 5 && layoutCheck.off > layoutCheck.ok) {
    layoutCheck.warned = true;
    toast(tr('Layout passt nicht', 'Layout mismatch'), tr(
      `Deine Tastatur liefert andere Zeichen als das Layout „${LAYOUT.name}“. Stell unter Einstellungen das passende Layout ein.`,
      `Your keyboard sends different characters than the “${LAYOUT.name}” layout. Pick the matching layout in Settings.`));
  }
}

let activeHandler = null;
window.addEventListener('keydown', (e) => {
  flashPressed(e.code);
  checkLayout(e);
  if (!activeHandler) return;
  const altGr = e.getModifierState && e.getModifierState('AltGraph');
  if ((e.ctrlKey && !altGr && !e.altKey) || e.metaKey) return;
  if (e.key === 'Tab' || e.key === ' ' || e.key === "'" || e.key === '/') e.preventDefault();
  activeHandler(e);
});

// ---------- Tipp-Session ----------
// ---------- Punkte ----------
// Jeder Treffer bringt 10 Punkte × Combo-Faktor (alle 10 Zeichen ohne Fehler +0,1, höchstens ×3).
// Ein Fehler kostet 20 Punkte. Am Ende wird mit dem Tempofaktor (WPM / 25, zwischen 0,5 und 3) multipliziert.
const comboMult = (combo) => 1 + Math.min(20, Math.floor(combo / 10)) / 10;
const tempoFactor = (wpm) => Math.round(Math.min(3, Math.max(0.5, wpm / 25)) * 100) / 100;
const ghostOn = (mode) => !!(mode && store.data.settings.ghost !== false && store.ghost(mode));

// Lesbarer Name einer Bestenliste
function modeLabel(mode) {
  const [kind, id] = mode.split(':');
  if (kind === 'lesson') { const i = LESSONS.findIndex((l) => l.id === id); return i < 0 ? id : `${i + 1}. ${LESSONS[i].title}`; }
  if (kind === 'code') return CODE_LEVELS[+id] ? `Code ${+id + 1}: ${CODE_LEVELS[+id].title}` : mode;
  return { weak: tr('Schwachstellen-Training', 'Weak-spot training'), custom: tr('Eigene Texte', 'Custom texts') }[kind] || mode;
}

class Session {
  constructor({ text, onDone, mode }) {
    this.text = text;
    this.i = 0;
    this.errors = 0;
    this.errAt = new Set();
    this.combo = 0;
    this.maxCombo = 0;
    this.xp = 0;
    this.points = 0;
    this.timeline = []; // ms seit Start, je getipptem Zeichen – wird zum Geist der nächsten Runden
    this.start = null;
    this.last = null;
    this.done = false;
    this.onDone = onDone;
    this.mode = mode;
    this.box = $('#typing');
    this.ghost = ghostOn(mode) ? store.ghost(mode) : null;
    this.gIdx = 0;
    if (this.ghost) this._ghostLoop();
  }
  get elapsed() { return this.start ? (performance.now() - this.start) / 1000 : 0; }
  get wpm() { const m = this.elapsed / 60; return m > 0 ? Math.round(this.i / 5 / m) : 0; }
  get acc() { return this.i + this.errors === 0 ? 100 : Math.round((this.i / (this.i + this.errors)) * 100); }

  // Position des Geists im aktuellen Text. Der Text ist meist neu generiert und kann anders lang sein,
  // deshalb wird der Fortschritt des Geists anteilig übertragen.
  ghostIndex() {
    if (!this.ghost || !this.start) return 0;
    const t = performance.now() - this.start;
    const g = this.ghost.t;
    let lo = 0, hi = g.length; // Anzahl der Einträge ≤ t
    while (lo < hi) { const m = (lo + hi) >> 1; if (g[m] <= t) lo = m + 1; else hi = m; }
    return Math.min(this.text.length, Math.floor((lo / this.ghost.len) * this.text.length));
  }

  _ghostLoop() {
    const tick = () => {
      if (this.done || !this.box?.isConnected) return;
      this._renderGhost();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  _renderGhost() {
    if (!this.ghost) return;
    const n = this.ghostIndex();
    if (n !== this.gIdx) {
      this.box.children[this.gIdx]?.classList.remove('ghost');
      this.gIdx = n;
      this.box.children[n]?.classList.add('ghost');
    }
    const el = $('#hGhost');
    if (!el) return;
    const d = this.i - n;
    el.textContent = n >= this.text.length && d < 0 ? tr('im Ziel', 'finished') : (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d);
    el.parentElement.classList.toggle('ahead', d > 0);
    el.parentElement.classList.toggle('behind', d < 0);
  }

  key(e) {
    const ch = charFromEvent(e);
    if (ch == null) return;
    const now = performance.now();
    if (!this.start) { this.start = now; this.last = now; }
    const expected = this.text[this.i];
    if (ch === expected) {
      store.recordKey(expected, true, now - this.last);
      this.last = now;
      this.i++;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.xp += 1 + Math.min(4, Math.floor(this.combo / 25));
      this.points += Math.round(10 * comboMult(this.combo));
      this.timeline.push(Math.round(now - this.start));
      if (this.combo === 50) unlock('combo50');
      if (this.combo === 200) unlock('combo200');
      beep(this.combo % 25 === 0 ? 1200 : 520, 0.03, 0.02);
    } else {
      store.recordKey(expected, false);
      this.errors++;
      this.errAt.add(this.i);
      this.combo = 0;
      this.points = Math.max(0, this.points - 20);
      leds.flash([e.code], '#ff2020', 220);
      beep(140, 0.12, 0.05);
    }
    this.render();
    if (this.i >= this.text.length) this.finish();
  }

  render() {
    const box = $('#typing');
    if (!box) return;
    box.innerHTML = [...this.text].map((c, j) => {
      let cls = j < this.i ? (this.errAt.has(j) ? 'done err' : 'done') : j === this.i ? 'cur' : '';
      if (this.ghost && j === this.gIdx) cls += ' ghost';
      return `<span class="${cls}">${c === ' ' ? '&nbsp;' : htmlChar(c)}</span>`;
    }).join('');
    $('#hWpm').textContent = this.wpm;
    $('#hAcc').textContent = this.acc + ' %';
    $('#hCombo').textContent = '×' + this.combo;
    $('#hCombo').parentElement.classList.toggle('hot', this.combo >= 50);
    $('#hPts').textContent = fmt(this.points);
    $('#hMult').textContent = '×' + dec(comboMult(this.combo), 1);
    $('#hXp').textContent = '+' + this.xp;
    this._renderGhost();
    showTarget(this.text[this.i]);
  }

  finish() {
    this.done = true;
    activeHandler = null;
    showTarget(null);
    const ms = this.elapsed * 1000;
    store.touchStreak(ms);
    const wpm = this.wpm;
    const tempo = tempoFactor(wpm);
    this.onDone({
      wpm, acc: this.acc, xp: this.xp, maxCombo: this.maxCombo, errors: this.errors, ms,
      mode: this.mode, points: this.points, tempo, score: Math.round(this.points * tempo),
      timeline: this.timeline,
      // Geist geschlagen = vor ihm im Ziel
      ghost: this.ghost ? (this.ghostIndex() < this.text.length ? 'won' : 'lost') : null,
    });
  }
}

function typingScreen(title, subtitle, text, onDone, back, mode) {
  kbWrap.classList.remove('hidden');
  view.innerHTML = `
    <div class="row" style="justify-content:space-between">
      <div><h1>${title}</h1><h2>${subtitle}</h2></div>
      <button class="btn ghost" id="back">${tr('Zurück', 'Back')}</button>
    </div>
    <div class="hud">
      <div>WPM<b id="hWpm">0</b></div><div>${tr('Genauigkeit', 'Accuracy')}<b id="hAcc">100 %</b></div>
      <div class="combo">Combo<b id="hCombo">×0</b></div>
      <div class="pts">${tr('Punkte', 'Points')}<b><span id="hPts">0</span> <small id="hMult">×${dec(1, 1)}</small></b></div>
      ${ghostOn(mode) ? `<div class="ghostHud">${tr('Geist', 'Ghost')}<b id="hGhost">±0</b></div>` : ''}
      <div>XP<b id="hXp">+0</b></div>
    </div>
    <div class="typing" id="typing"></div>
    <p class="muted" style="font-size:12px">${tr('Einfach lostippen – der Timer startet mit dem ersten Anschlag. Esc bricht ab.', 'Just start typing – the timer starts with the first keystroke. Esc cancels.')}
    ${ghostOn(mode) ? tr(`Der gestrichelte Rahmen ist dein Geist: deine bisher schnellste Runde (${store.ghost(mode).wpm ?? '?'} WPM).`, `The dashed frame is your ghost: your fastest run so far (${store.ghost(mode).wpm ?? '?'} WPM).`) : ''}</p>`;
  const s = new Session({ text, onDone, mode });
  s.render();
  activeHandler = (e) => { if (e.key === 'Escape') { activeHandler = null; showTarget(null); back(); return; } s.key(e); };
  $('#back').onclick = () => { activeHandler = null; showTarget(null); back(); };
}

// ---------- Bosskampf ----------
// Jedes richtige Zeichen trifft den Boss, jeder Tippfehler trifft dich.
// Pro Wort lädt der Boss einen Angriff auf: Ist das Wort (samt Leerzeichen) vorher fertig, ist er pariert
// und du konterst mit Zusatzschaden – sonst trifft er. Unter halber Lebensenergie wird er wütend und schneller.
const bossUnlocked = (b) => (store.data.lessons[LESSONS[b.after].id]?.stars || 0) >= 1;
const ALL_KEYS = ROWS.flat().map((k) => k.code);

// Bosstext: Mischung aus den drei Lektionen des Blocks, Schwerpunkt auf der letzten
function bossText(b, len) {
  let t = '';
  while (t.length < len) {
    const idx = Math.random() < 0.6 ? b.after : Math.max(0, b.after - 1 - Math.floor(Math.random() * 2));
    t += (t ? ' ' : '') + generateText(idx, 70);
  }
  return t;
}

class BossFight {
  constructor(boss, onDone) {
    this.boss = boss;
    this.onDone = onDone;
    this.text = bossText(boss, Math.round(boss.hp * 0.9));
    this.i = 0;
    this.bossHp = boss.hp;
    this.hp = PLAYER_HP;
    this.errors = 0;
    this.errAt = new Set();
    this.combo = 0;
    this.maxCombo = 0;
    this.parries = 0;
    this.hitsTaken = 0;
    this.start = null;
    this.last = null;
    this.word = null;      // [start, end) des Worts, gegen das der Angriff läuft
    this.atkStart = 0;
    this.atkEnd = 0;
    this.done = false;
    this._loop();
  }
  get raging() { return this.bossHp <= this.boss.hp * RAGE_AT; }
  get elapsed() { return this.start ? (performance.now() - this.start) / 1000 : 0; }
  get wpm() { const m = this.elapsed / 60; return m > 0 ? Math.round(this.i / 5 / m) : 0; }
  get acc() { return this.i + this.errors === 0 ? 100 : Math.round((this.i / (this.i + this.errors)) * 100); }

  _arm(now) {
    this.word = wordAt(this.text, this.i);
    this.atkStart = now;
    this.atkEnd = now + attackTime(this.boss, this.word[1] - this.i, this.raging);
  }

  _loop() {
    const tick = () => {
      if (this.done || bossFight !== this || !$('#bossArena')) return;
      const now = performance.now();
      if (this.start && now >= this.atkEnd) this._bossHits(now);
      const bar = $('#bAtk');
      if (bar) bar.style.width = this.start ? `${Math.min(100, ((now - this.atkStart) / (this.atkEnd - this.atkStart)) * 100)}%` : '0%';
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  _fx(el, cls) {
    const e = $(el);
    if (!e) return;
    e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls);
  }

  _float(text, cls) {
    const box = $('#bossArena');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'bfloat ' + cls;
    el.textContent = text;
    el.style.left = `${30 + Math.random() * 40}%`;
    box.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  _bossHits(now) {
    this.hp = Math.max(0, this.hp - this.boss.dmg);
    this.hitsTaken++;
    this.combo = 0;
    this._fx('#bossArena', 'hurt');
    this._float(`−${this.boss.dmg}`, 'me');
    leds.flash(ALL_KEYS, '#ff2020', 260);
    setTimeout(() => !this.done && showTarget(this.text[this.i]), 280);
    beep(90, 0.25, 0.07);
    if (this.hp <= 0) return this.finish(false);
    this._arm(now); // nächster Angriff auf dasselbe Wort
    this.render();
  }

  key(e) {
    if (this.done) return;
    const ch = charFromEvent(e);
    if (ch == null) return;
    const now = performance.now();
    if (!this.start) { this.start = now; this.last = now; this._arm(now); }
    const expected = this.text[this.i];
    if (ch === expected) {
      store.recordKey(expected, true, now - this.last);
      this.last = now;
      this.i++;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      const wasRaging = this.raging;
      let dmg = hitDamage(this.combo);
      // Wort vor dem Angriff fertig → pariert, Konter
      if (this.i >= this.word[1]) {
        this.parries++;
        dmg += PARRY_BONUS;
        this._float(tr(`Pariert! −${dmg}`, `Parried! −${dmg}`), 'parry');
        beep(1040, 0.06, 0.04);
      } else beep(420 + Math.min(4, this.combo / 20) * 120, 0.03, 0.02);
      this.bossHp = Math.max(0, this.bossHp - dmg);
      this._fx('#bIcon', 'hit');
      if (this.bossHp <= 0) { this.render(); return this.finish(true); }
      if (!wasRaging && this.raging) { toast(`${this.boss.icon} ${this.boss.name}`, tr('wird wütend und greift schneller an!', 'is enraged and attacks faster!')); beep(200, 0.3, 0.06); }
      if (this.i >= this.word[1]) this._arm(now);
      // Text nachschieben, falls der Boss noch steht
      if (this.text.length - this.i < 60) this.text += ' ' + bossText(this.boss, 120);
    } else {
      store.recordKey(expected, false);
      this.errors++;
      this.errAt.add(this.i);
      this.combo = 0;
      this.hp = Math.max(0, this.hp - MISS_DMG);
      this._fx('#pHp', 'hit');
      leds.flash([e.code], '#ff2020', 220);
      beep(140, 0.12, 0.05);
      if (this.hp <= 0) { this.render(); return this.finish(false); }
    }
    this.render();
  }

  render() {
    const b = this.boss;
    $('#bHp').style.width = `${(this.bossHp / b.hp) * 100}%`;
    $('#bHpT').textContent = `${this.bossHp} / ${b.hp}`;
    $('#pHpBar').style.width = `${(this.hp / PLAYER_HP) * 100}%`;
    $('#pHpT').textContent = `${this.hp} / ${PLAYER_HP}`;
    $('#bossArena').classList.toggle('rage', this.raging);
    $('#hWpm').textContent = this.wpm;
    $('#hAcc').textContent = this.acc + ' %';
    $('#hCombo').textContent = '×' + this.combo;
    $('#hDmg').textContent = hitDamage(this.combo);
    // Nur einen Ausschnitt um die Schreibposition zeigen – der Bosstext wächst bei Bedarf
    const from = Math.max(0, this.text.lastIndexOf(' ', this.i - 40) + 1);
    const to = Math.min(this.text.length, from + 150);
    const [ws, we] = this.word || wordAt(this.text, this.i);
    let html = '';
    for (let j = from; j < to; j++) {
      const c = this.text[j];
      let cls = j < this.i ? (this.errAt.has(j) ? 'done err' : 'done') : j === this.i ? 'cur' : '';
      if (j >= ws && j < we) cls += ' target';
      html += `<span class="${cls}">${c === ' ' ? '&nbsp;' : htmlChar(c)}</span>`;
    }
    $('#typing').innerHTML = html;
    showTarget(this.text[this.i]);
  }

  finish(won) {
    this.done = true;
    activeHandler = null;
    showTarget(null);
    const ms = this.elapsed * 1000;
    store.touchStreak(ms);
    this.onDone({ won, wpm: this.wpm, acc: this.acc, maxCombo: this.maxCombo, errors: this.errors, ms,
      hp: this.hp, bossHp: this.bossHp, parries: this.parries, hitsTaken: this.hitsTaken, xp: 0 });
  }
}

// Bosskarte über die ganze Breite, nach der letzten Lektion seines Blocks
function bossCard(lessonIdx) {
  const bi = BOSSES.findIndex((b) => b.after === lessonIdx);
  if (bi < 0) return '';
  const b = BOSSES[bi];
  const open = bossUnlocked(b);
  const rec = store.data.bosses?.[b.id];
  const info = rec?.wins
    ? tr(`🏆 Besiegt (${rec.wins}×) · Bestzeit ${dec(rec.bestMs / 1000, 1)} s · bestes Restleben ${rec.bestHp}`,
      `🏆 Defeated (${rec.wins}×) · Best time ${dec(rec.bestMs / 1000, 1)} s · best HP left ${rec.bestHp}`)
    : rec?.tries ? tr(`${rec.tries} Versuch${rec.tries > 1 ? 'e' : ''} – noch nicht besiegt`, `${rec.tries} attempt${rec.tries > 1 ? 's' : ''} – not defeated yet`)
    : open ? tr('Bereit zum Kampf', 'Ready to fight') : tr(`🔒 Schließ Lektion ${b.after + 1} ab`, `🔒 Complete lesson ${b.after + 1}`);
  return `<div class="card lesson boss ${open ? '' : 'locked'} ${rec?.wins ? 'beaten' : ''}" data-boss="${bi}">
    <div class="num">${b.icon}</div>
    <div class="t">Boss: ${b.name}<div class="muted" style="font-size:12px">${b.desc} · ${b.hp} ${tr('LP', 'HP')} · ${tr('Angriffstempo', 'Attack speed')} ${b.wpm} WPM</div>
      <div class="muted" style="font-size:12px">${info}</div></div>
    <span class="caps" style="font-size:11px;color:var(--accent)">${open ? tr('Kämpfen ⚔', 'Fight ⚔') : ''}</span></div>`;
}

let bossFight = null; // laufender Kampf – wird beim Verlassen beendet, damit seine Angriffsschleife stoppt
function startBoss(bi) {
  const b = BOSSES[bi];
  if (bossFight) bossFight.done = true;
  kbWrap.classList.remove('hidden');
  const back = () => { if (bossFight) bossFight.done = true; activeHandler = null; showTarget(null); go('lessons'); };
  view.innerHTML = `
    <div class="row" style="justify-content:space-between">
      <div><h1>${tr('Bosskampf', 'Boss fight')}: ${b.name}</h1><h2>${b.desc}</h2></div>
      <button class="btn ghost" id="back">${tr('Fliehen', 'Flee')}</button>
    </div>
    <div class="card bossArena" id="bossArena">
      <div class="bside">
        <div class="bicon" id="bIcon">${b.icon}</div>
        <div style="flex:1">
          <div class="row" style="justify-content:space-between"><b>${b.name}</b><span class="muted" id="bHpT"></span></div>
          <div class="hpbar boss"><i id="bHp"></i></div>
          <div class="caps muted" style="font-size:10px;margin-top:8px">${tr('Angriff lädt', 'Attack charging')} <span class="rageTag">· ${tr('wütend', 'enraged')}</span></div>
          <div class="hpbar atk"><i id="bAtk"></i></div>
        </div>
      </div>
      <div class="bside" id="pHp">
        <div class="bicon">🔨</div>
        <div style="flex:1">
          <div class="row" style="justify-content:space-between"><b>${tr('Du', 'You')}</b><span class="muted" id="pHpT"></span></div>
          <div class="hpbar me"><i id="pHpBar"></i></div>
        </div>
      </div>
    </div>
    <div class="hud">
      <div>WPM<b id="hWpm">0</b></div><div>${tr('Genauigkeit', 'Accuracy')}<b id="hAcc">100 %</b></div>
      <div class="combo">Combo<b id="hCombo">×0</b></div><div>${tr('Schaden/Zeichen', 'Damage/char')}<b id="hDmg">1</b></div>
    </div>
    <div class="typing" id="typing"></div>
    <p class="muted" style="font-size:12px">${tr(`Tipp das markierte Wort samt Leerzeichen, bevor der Angriffsbalken voll ist – dann parierst du und
    konterst mit +${PARRY_BONUS} Schaden. Sonst trifft dich der Boss (−${b.dmg}). Jeder Tippfehler kostet ${MISS_DMG} Lebenspunkte.
    Der Kampf beginnt mit dem ersten Anschlag. Esc flieht.`, `Type the highlighted word including the space before the attack bar fills up – then you parry and
    counter with +${PARRY_BONUS} damage. Otherwise the boss hits you (−${b.dmg}). Every typo costs ${MISS_DMG} HP.
    The fight starts with the first keystroke. Esc flees.`)}</p>`;
  const f = bossFight = new BossFight(b, (r) => bossResult(bi, r));
  f.render();
  activeHandler = (e) => { if (e.key === 'Escape') return back(); f.key(e); };
  $('#back').onclick = back;
}

function bossResult(bi, r) {
  const b = BOSSES[bi];
  const prev = store.data.bosses?.[b.id];
  const first = r.won && !prev?.wins;
  r.xp = r.won ? (first ? 100 + 50 * bi : 30 + 10 * bi) + r.parries * 2 : Math.round((1 - r.bossHp / b.hp) * 30);
  store.data.xp += r.xp;
  const rec = (store.data.bosses ||= {})[b.id] ||= { wins: 0, tries: 0, bestMs: 0, bestHp: 0 };
  rec.tries++;
  if (r.won) {
    rec.wins++;
    if (!rec.bestMs || r.ms < rec.bestMs) rec.bestMs = Math.round(r.ms);
    rec.bestHp = Math.max(rec.bestHp, r.hp);
    unlock('boss1');
    if (r.hp === PLAYER_HP) unlock('flawless');
    if (BOSSES.every((x) => store.data.bosses[x.id]?.wins)) unlock('bossAll');
  }
  store.data.history.push({ date: Date.now(), wpm: r.wpm, acc: r.acc, mode: 'boss:' + b.id });
  store.data.history = store.data.history.slice(-300);
  if (r.won) checkGlobalAchievements(r);
  store.save();
  renderRank();
  if (r.won) { beep(660, 0.12, 0.05); setTimeout(() => beep(990, 0.12, 0.05), 130); setTimeout(() => beep(1320, 0.25, 0.05), 260); }
  const next = b.after + 1 < LESSONS.length ? () => startLesson(b.after + 1) : null;
  const extra = r.won
    ? `<div class="card bossWin"><div style="font-size:40px">${b.icon} 💥</div>
        <h3>${tr(`${b.name} ist besiegt!`, `${b.name} is defeated!`)}</h3>
        <p class="muted">${tr(`Restleben ${r.hp} / ${PLAYER_HP} · ${r.parries} Angriffe pariert · ${r.hitsTaken}× getroffen`,
          `HP left ${r.hp} / ${PLAYER_HP} · ${r.parries} attack${r.parries === 1 ? '' : 's'} parried · hit ${r.hitsTaken}×`)} · ${dec(r.ms / 1000, 1)} s
        ${first ? `<br><b style="color:var(--accent2)">${tr('Erster Sieg – Bonus-XP!', 'First victory – bonus XP!')}</b>` : ''}</p></div>`
    : `<div class="card"><h3>${tr('Niederlage', 'Defeat')}</h3>
        <p class="muted">${tr(`${b.name} hatte noch ${r.bossHp} von ${b.hp} Lebenspunkten. ${r.hitsTaken}× getroffen, ${r.errors} Tippfehler.`,
          `${b.name} still had ${r.bossHp} of ${b.hp} HP. Hit ${r.hitsTaken}×, ${r.errors} typo${r.errors === 1 ? '' : 's'}.`)}
        ${r.hitsTaken > r.errors ? tr('Tipp: Ein bisschen schneller werden – der Boss ist dir davongelaufen.', 'Tip: Speed up a little – the boss outpaced you.') : tr('Tipp: Lieber etwas langsamer und genauer tippen – die Fehler haben dich die meisten Lebenspunkte gekostet.', 'Tip: Type a bit slower and more accurately – your typos cost you most of your HP.')}</p></div>`;
  resultScreen(r.won ? tr('Sieg!', 'Victory!') : tr('Besiegt …', 'Defeated …'), r, extra, () => startBoss(bi), r.won ? next : null);
}

// ---------- Bewertung ----------
function targetWpm(idx) { return Math.round(10 + idx * 1.8); }
function starsFor(idx, wpm, acc) {
  if (acc < 85) return 0;
  let s = 1;
  if (acc >= 93 && wpm >= targetWpm(idx) * 0.75) s = 2;
  if (acc >= 97 && wpm >= targetWpm(idx)) s = 3;
  return s;
}
const starHtml = (n) => `<span class="stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(3 - n)}</span></span>`;

function checkGlobalAchievements(r) {
  if (r.acc === 100) unlock('perfect');
  if (r.wpm >= 20) unlock('wpm20');
  if (r.wpm >= 40) unlock('wpm40');
  if (r.wpm >= 60) unlock('wpm60');
  if (store.data.streak.count >= 3) unlock('streak3');
  if (store.data.streak.count >= 7) unlock('streak7');
}

// Bestenliste einer Runde als Tabelle, die aktuelle Runde hervorgehoben
function highscoreTable(mode, mark) {
  const list = store.data.scores?.[mode] || [];
  if (!list.length) return `<p class="muted">${tr('Noch keine Einträge.', 'No entries yet.')}</p>`;
  return `<table class="hs"><tr><th>#</th><th>${tr('Punkte', 'Points')}</th><th>WPM</th><th>${tr('Genauigkeit', 'Accuracy')}</th><th>Combo</th><th>${tr('Datum', 'Date')}</th></tr>
    ${list.map((e, i) => `<tr class="${e === mark ? 'me' : ''}"><td>${i + 1}</td><td><b>${fmt(e.score)}</b></td><td>${e.wpm}</td><td>${e.acc} %</td>
      <td>×${e.combo}</td><td>${fmtDate(e.date)}</td></tr>`).join('')}</table>`;
}

// Bestwert jeder Trainingsart; ein Klick auf eine Zeile zeigt die ganze Liste
function highscoreOverview() {
  const order = [...LESSONS.map((l) => `lesson:${l.id}`), ...CODE_LEVELS.map((_, i) => `code:${i}`), 'weak', 'custom'];
  const modes = order.filter((m) => store.data.scores?.[m]?.length);
  const game = store.data.gameHigh ? `<p class="muted" style="margin-top:10px">${tr('Funkenregen', 'Spark Rain')}: <b>${fmt(store.data.gameHigh)}</b> ${tr('Punkte', 'points')}</p>` : '';
  if (!modes.length) return `<p class="muted">${tr('Noch keine Punkte – schließ eine Lektion ab, dann erscheint hier dein Bestwert.', 'No points yet – complete a lesson and your best score will show up here.')}</p>` + game;
  return `<table class="hs click"><tr><th>Training</th><th>${tr('Bestwert', 'Best')}</th><th>WPM</th><th>${tr('Genauigkeit', 'Accuracy')}</th><th>${tr('Runden', 'Rounds')}</th></tr>
    ${modes.map((m) => { const b = store.data.scores[m][0]; return `<tr data-hs="${m}"><td>${modeLabel(m)}</td><td><b>${fmt(b.score)}</b></td>
      <td>${b.wpm}</td><td>${b.acc} %</td><td>${store.data.scores[m].length}</td></tr>`; }).join('')}</table>
    <div id="hsDetail"></div>${game}`;
}

// Punkte eintragen, Achievements prüfen und die Punkte-Karte für das Ergebnis bauen
function scoreResult(r) {
  if (!r.mode || r.score == null) return '';
  const prevBest = store.data.scores?.[r.mode]?.[0]?.score || 0;
  const entry = { score: r.score, wpm: r.wpm, acc: r.acc, combo: r.maxCombo, date: Date.now() };
  const place = store.addScore(r.mode, entry, r.timeline);
  if (r.ghost === 'won') unlock('ghost');
  if (r.score >= 5000) unlock('score5k');
  if (r.score >= 10000) unlock('score10k');
  store.save();
  if (place === 1 && prevBest > 0) { toast(tr('🏆 Neuer Rekord!', '🏆 New record!'), tr(`${fmt(r.score)} Punkte – vorher ${fmt(prevBest)}`, `${fmt(r.score)} points – previously ${fmt(prevBest)}`)); beep(880, 0.1, 0.05); setTimeout(() => beep(1320, 0.15, 0.05), 110); }
  const ghostMsg = r.ghost === 'won' ? `<b style="color:var(--ok)">${tr('👻 Geist geschlagen – du warst vor ihm im Ziel!', '👻 Ghost beaten – you finished ahead of it!')}</b>`
    : r.ghost === 'lost' ? `<span class="muted">${tr('👻 Der Geist war schneller im Ziel.', '👻 The ghost finished first.')}</span>` : '';
  const placeMsg = place === 1 ? (prevBest ? tr('🏆 Neuer Rekord!', '🏆 New record!') : tr('🏆 Erster Eintrag – ab der nächsten Runde läuft dein Geist mit.', '🏆 First entry – from the next round on, your ghost runs along.'))
    : place ? tr(`Platz ${place} der Bestenliste`, `Rank ${place} on the leaderboard`) : tr(`Nicht in den Top ${store.data.scores[r.mode].length}`, `Not in the top ${store.data.scores[r.mode].length}`);
  return `<div class="card score">
      <div class="row" style="justify-content:space-between;align-items:flex-end">
        <div><div class="caps muted" style="font-size:11px">${tr('Punkte', 'Points')}</div><div class="big">${fmt(r.score)}</div>
          <div class="muted" style="font-size:12px">${tr(`${fmt(r.points)} Trefferpunkte × ${dec(r.tempo, 2)} Tempofaktor`, `${fmt(r.points)} hit points × ${dec(r.tempo, 2)} tempo factor`)}</div></div>
        <div style="text-align:right"><div style="font-size:18px">${placeMsg}</div>${ghostMsg}</div>
      </div>
      <h3 style="margin-top:16px">${tr('Bestenliste', 'Leaderboard')}: ${modeLabel(r.mode)}</h3>
      ${highscoreTable(r.mode, entry)}
    </div>`;
}

function resultScreen(title, r, extraHtml, again, next) {
  kbWrap.classList.add('hidden');
  const scoreHtml = scoreResult(r);
  view.innerHTML = `
    <h1>${title}</h1><h2>${tr('Ergebnis', 'Result')}</h2>
    ${scoreHtml}
    <div class="grid g4" style="margin-top:16px">
      <div class="card stat"><div class="v">${r.wpm}</div><div class="l">${tr('Wörter / Min', 'Words / min')}</div></div>
      <div class="card stat"><div class="v">${r.acc} %</div><div class="l">${tr('Genauigkeit', 'Accuracy')}</div></div>
      <div class="card stat"><div class="v">×${r.maxCombo}</div><div class="l">${tr('Beste Combo', 'Best combo')}</div></div>
      <div class="card stat"><div class="v">+${r.xp}</div><div class="l">${tr('XP verdient', 'XP earned')}</div></div>
    </div>
    <div style="margin:22px 0">${extraHtml || ''}</div>
    <div class="row">
      <button class="btn" id="again">${tr('Nochmal', 'Again')}</button>
      ${next ? `<button class="btn ghost" id="next">${tr('Nächste Lektion →', 'Next lesson →')}</button>` : ''}
      <button class="btn ghost" id="home">${tr('Zur Schmiede', 'To the Forge')}</button>
    </div>`;
  $('#again').onclick = again;
  if (next) $('#next').onclick = next;
  $('#home').onclick = () => go('home');
}

function lessonUnlocked(idx) {
  return idx === 0 || (store.data.lessons[LESSONS[idx - 1].id]?.stars || 0) >= 1;
}

function startLesson(idx) {
  const L = LESSONS[idx];
  typingScreen(`${idx + 1}. ${L.title}`, L.hint, generateText(idx), (r) => {
    const stars = starsFor(idx, r.wpm, r.acc);
    const prev = store.data.lessons[L.id] || { stars: 0, bestWpm: 0, bestAcc: 0 };
    const isNewBest = stars > prev.stars;
    const bonus = stars * 25 + (isNewBest ? 50 : 0);
    r.xp += bonus;
    store.data.lessons[L.id] = { stars: Math.max(prev.stars, stars), bestWpm: Math.max(prev.bestWpm, r.wpm), bestAcc: Math.max(prev.bestAcc, r.acc) };
    store.data.xp += r.xp;
    store.data.history.push({ date: Date.now(), wpm: r.wpm, acc: r.acc, mode: L.id });
    store.data.history = store.data.history.slice(-300);
    unlock('first');
    if ((store.data.lessons['home-r']?.stars || 0) === 3 && (store.data.lessons['home-l']?.stars || 0) === 3) unlock('home');
    if (LESSONS.every((l) => store.data.lessons[l.id]?.stars === 3)) unlock('allstars');
    checkGlobalAchievements(r);
    store.save();
    renderRank();
    const extra = `<div class="card"><div class="row" style="font-size:28px">${starHtml(stars)}</div>
      <p class="muted">${tr(`Ziel für 3 Sterne: ≥ ${targetWpm(idx)} WPM bei ≥ 97 % Genauigkeit · 2 Sterne: ≥ ${Math.round(targetWpm(idx) * .75)} WPM / 93 % · 1 Stern: ≥ 85 % Genauigkeit.`,
        `Goal for 3 stars: ≥ ${targetWpm(idx)} WPM at ≥ 97 % accuracy · 2 stars: ≥ ${Math.round(targetWpm(idx) * .75)} WPM / 93 % · 1 star: ≥ 85 % accuracy.`)}
      ${stars === 0 ? `<br><b style="color:var(--bad)">${tr('Langsamer tippen, sauberer treffen – dann klappt’s.', 'Type slower, hit cleaner – then you’ll make it.')}</b>` : ''}
      Bonus: +${bonus} XP</p></div>`;
    const hasNext = idx + 1 < LESSONS.length && lessonUnlocked(idx + 1);
    resultScreen(L.title, r, extra, () => startLesson(idx), hasNext ? () => startLesson(idx + 1) : null);
  }, () => go('lessons'), `lesson:${L.id}`);
}

function startWeakTraining() {
  const weak = store.weakChars();
  typingScreen(tr('Schwachstellen', 'Weak spots'), weak.length ? tr(`Fokus auf: ${weak.join(' ')}`, `Focus on: ${weak.join(' ')}`) : tr('Noch zu wenig Daten – gemischtes Training', 'Not enough data yet – mixed training'), generateWeakText(weak), (r) => {
    store.data.xp += r.xp;
    store.data.history.push({ date: Date.now(), wpm: r.wpm, acc: r.acc, mode: 'weak' });
    checkGlobalAchievements(r);
    store.save(); renderRank();
    resultScreen(tr('Schwachstellen-Training', 'Weak-spot training'), r, '', startWeakTraining);
  }, () => go('home'), 'weak');
}

// ---------- Code-Schmiede ----------
function startCode(i) {
  const L = CODE_LEVELS[i];
  typingScreen(`Code ${i + 1}: ${L.title}`, `<span style="text-transform:none;letter-spacing:0">${esc(L.chars)} · ${esc(L.hint)}</span>`, generateCodeText(i), (r) => {
    const prev = store.data.code[i] || { bestWpm: 0, bestAcc: 0 };
    store.data.code[i] = { bestWpm: Math.max(prev.bestWpm, r.wpm), bestAcc: Math.max(prev.bestAcc, r.acc) };
    store.data.xp += r.xp;
    store.data.history.push({ date: Date.now(), wpm: r.wpm, acc: r.acc, mode: 'code' + i });
    checkGlobalAchievements(r);
    store.save(); renderRank();
    resultScreen(`Code ${i + 1}: ${L.title}`, r, '', () => startCode(i), i + 1 < CODE_LEVELS.length ? () => startCode(i + 1) : null);
  }, () => go('lessons'), `code:${i}`);
}

// ---------- Eigene Texte ----------
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function addCustomText(title, raw) {
  const text = sanitize(raw);
  if (text.length < 20) { toast(tr('Text zu kurz', 'Text too short'), tr('Mindestens 20 tippbare Zeichen.', 'At least 20 typeable characters.')); return false; }
  store.data.customTexts.push({ id: Date.now().toString(36), title: title.trim() || text.slice(0, 30), text, pos: 0 });
  store.save();
  return true;
}

function startCustom(id) {
  const T = store.data.customTexts.find((t) => t.id === id);
  if (!T) return go('lessons');
  const c = chunkAt(T.text, T.pos);
  const pct = Math.round((T.pos / T.text.length) * 100);
  typingScreen(esc(T.title), tr(`Eigener Text · ${pct} % geschafft`, `Custom text · ${pct} % done`), c.text, (r) => {
    T.pos = c.next;
    store.data.xp += r.xp;
    store.data.history.push({ date: Date.now(), wpm: r.wpm, acc: r.acc, mode: 'custom' });
    checkGlobalAchievements(r);
    store.save(); renderRank();
    resultScreen(esc(T.title), r, c.next === 0 ? `<p class="muted">${tr('Text komplett getippt – nächste Runde beginnt von vorn.', 'Text fully typed – the next round starts from the beginning.')}</p>` : '',
      () => { T.pos = Math.max(0, T.text.lastIndexOf(c.text)); startCustom(id); }, () => startCustom(id));
  }, () => go('lessons'), 'custom');
}

// ---------- Fortschritt pro Taste ----------
let selectedKey = null;
function renderKeyProgress() {
  const keys = store.trackedKeys();
  const pickEl = $('#keyPick'), chart = $('#keyChart');
  if (!pickEl) return;
  if (!keys.length) { chart.innerHTML = `<p class="muted">${tr('Noch keine Daten – tippe ein paar Lektionen.', 'No data yet – type a few lessons.')}</p>`; return; }
  if (!keys.includes(selectedKey)) selectedKey = store.weakChars(1)[0] || keys[0];
  pickEl.innerHTML = keys.slice(0, 40).map((k) =>
    `<button class="btn ghost keychip ${k === selectedKey ? 'on' : ''}" data-k="${esc(k)}">${esc(k)}</button>`).join('');
  pickEl.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { selectedKey = b.dataset.k; renderKeyProgress(); }; });

  const h = store.keyHistory(selectedKey);
  if (h.length < 1) { chart.innerHTML = `<p class="muted">${tr(`Für „${esc(selectedKey)}“ gibt es noch zu wenig Anschläge pro Tag.`, `Not enough keystrokes per day for “${esc(selectedKey)}” yet.`)}</p>`; return; }
  const W = 600, H = 140, pad = 24;
  const x = (i) => pad + (h.length === 1 ? (W - 2 * pad) / 2 : (i / (h.length - 1)) * (W - 2 * pad));
  const maxErr = Math.max(0.1, ...h.map((d) => d.err));
  const maxAvg = Math.max(300, ...h.map((d) => d.avg));
  const yE = (d) => H - pad - (d.err / maxErr) * (H - 2 * pad);
  const yA = (d) => H - pad - (d.avg / maxAvg) * (H - 2 * pad);
  const line = (f, col) => h.length > 1
    ? `<polyline points="${h.map((d, i) => `${x(i)},${f(d)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2.5"/>` : '';
  const dots = (f, col) => h.map((d, i) => `<circle cx="${x(i)}" cy="${f(d)}" r="3.5" fill="${col}"><title>${d.date}: ${tr(`${Math.round(d.err * 100)} % Fehler, ${Math.round(d.avg)} ms, ${d.n} Anschläge`, `${Math.round(d.err * 100)} % errors, ${Math.round(d.avg)} ms, ${d.n} keystrokes`)}</title></circle>`).join('');
  const first = h[0], last = h[h.length - 1];
  const trend = (a, b, unit, f) => { const dlt = f(b) - f(a); return `${f(b)} ${unit} <span style="color:${dlt <= 0 ? 'var(--good, #4ade80)' : 'var(--bad, #f87171)'}">(${dlt > 0 ? '+' : ''}${dlt})</span>`; };
  chart.innerHTML = `<div class="row" style="gap:24px">
      <div><span class="caps muted" style="font-size:11px">${tr('Taste', 'Key')}</span><div style="font-size:32px;font-family:monospace">${esc(selectedKey)}</div></div>
      <div><span class="caps muted" style="font-size:11px">${tr('Fehlerquote', 'Error rate')}</span><div>${trend(first, last, '%', (d) => Math.round(d.err * 100))}</div></div>
      <div><span class="caps muted" style="font-size:11px">${tr('Zeit / Anschlag', 'Time / keystroke')}</span><div>${trend(first, last, 'ms', (d) => Math.round(d.avg))}</div></div>
      <div><span class="caps muted" style="font-size:11px">${tr('Tage', 'Days')}</span><div>${h.length}</div></div></div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:160px;margin-top:8px">
      <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="#333"/>
      ${line(yE, '#f87171')}${line(yA, '#ff9f1f')}${dots(yE, '#f87171')}${dots(yA, '#ff9f1f')}
      <text x="${pad}" y="${H - 6}" fill="#8b8b93" font-size="10">${first.date}</text>
      <text x="${W - pad}" y="${H - 6}" fill="#8b8b93" font-size="10" text-anchor="end">${last.date}</text>
    </svg>`;
}

// Klick auf Bildschirmtastatur wählt in der Statistik die Taste
kbEl.addEventListener('click', (e) => {
  const el = e.target.closest('[data-code]');
  if (!el || !$('#keyPick')) return;
  const k = KEY_BY_CODE.get(el.dataset.code);
  const c = k?.n?.toLowerCase();
  if (c && c.trim()) { selectedKey = c; renderKeyProgress(); }
});

// ---------- Views ----------
const views = {
  home() {
    kbWrap.classList.remove('hidden');
    showTarget(null);
    homeRowGlow();
    const d = store.data;
    const r = store.rank();
    const nextIdx = Math.max(0, LESSONS.findIndex((l, i) => lessonUnlocked(i) && (d.lessons[l.id]?.stars || 0) < 3));
    const last = d.history.slice(-10);
    const avgWpm = last.length ? Math.round(last.reduce((a, h) => a + h.wpm, 0) / last.length) : 0;
    const mins = d.minutesToday.date === new Date().toISOString().slice(0, 10) ? Math.round(d.minutesToday.ms / 60000) : 0;
    view.innerHTML = `
      <h1>${tr('Willkommen in der Schmiede', 'Welcome to the Forge')}</h1>
      <h2>${r.name} · Level ${r.level}${r.next ? tr(` · noch ${r.next.xp - d.xp} XP bis ${r.next.name}`, ` · ${r.next.xp - d.xp} XP to ${r.next.name}`) : ''}</h2>
      <div class="grid g4">
        <div class="card stat"><div class="v">🔥 ${d.streak.count}</div><div class="l">${tr('Tage in Folge', 'Day streak')}</div></div>
        <div class="card stat"><div class="v">${avgWpm}</div><div class="l">${tr('Ø WPM (letzte 10)', 'Ø WPM (last 10)')}</div></div>
        <div class="card stat"><div class="v">${mins}/${d.settings.dailyGoal}</div><div class="l">${tr('Minuten heute', 'Minutes today')}</div>
          <div class="bar"><i style="width:${Math.min(100, (mins / d.settings.dailyGoal) * 100)}%"></i></div></div>
        <div class="card stat"><div class="v">${Object.keys(d.achievements).length}/${ACHIEVEMENTS.length}</div><div class="l">Achievements</div></div>
      </div>
      <div class="row" style="margin-top:22px">
        <button class="btn" id="cont">▶ ${tr('Weiter', 'Continue')}: ${LESSONS[nextIdx].title}</button>
        <button class="btn ghost" id="weak">${tr('Schwachstellen trainieren', 'Train weak spots')}</button>
        <button class="btn ghost" id="game">${tr('Funkenregen spielen', 'Play Spark Rain')}</button>
      </div>
      <p class="muted" style="margin-top:18px">${tr(`Leg die Finger auf die Grundreihe: <b>${HOME_L}</b> – <b>${HOME_R}</b>. Die Farben zeigen, welcher Finger welche Taste drückt.`, `Place your fingers on the home row: <b>${HOME_L}</b> – <b>${HOME_R}</b>. The colors show which finger presses which key.`)}</p>`;
    $('#cont').onclick = () => startLesson(nextIdx);
    $('#weak').onclick = startWeakTraining;
    $('#game').onclick = () => go('game');
  },

  lessons() {
    kbWrap.classList.add('hidden');
    view.innerHTML = `<h1>${tr('Lektionen', 'Lessons')}</h1><h2>${tr('Von der Grundreihe zum Meisterschmied', 'From the home row to master smith')}</h2>
      <div class="grid g3">${LESSONS.map((l, i) => {
        const st = store.data.lessons[l.id];
        const open = lessonUnlocked(i);
        return `<div class="card lesson ${open ? '' : 'locked'}" data-i="${i}">
          <div class="num">${i + 1}</div>
          <div class="t">${l.title}<div class="muted" style="font-size:12px">${st ? `Best: ${st.bestWpm} WPM · ${st.bestAcc} %` : open ? tr('Neu', 'New') : tr('🔒 Gesperrt', '🔒 Locked')}</div></div>
          ${starHtml(st?.stars || 0)}</div>${bossCard(i)}`;
      }).join('')}</div>
      <h2 style="margin-top:28px">${tr('Code-Schmiede', 'Code Forge')}</h2>
      <p class="muted">${tr('Sonderzeichen fürs Programmieren – Klammern, Operatoren und AltGr-Zeichen wie { } [ ] \\ | ~ @', 'Special characters for programming – brackets, operators and AltGr characters like { } [ ] \\ | ~ @')}</p>
      <div class="grid g3">${CODE_LEVELS.map((l, i) => {
        const st = store.data.code[i];
        return `<div class="card lesson" data-code="${i}">
          <div class="num">{${i + 1}}</div>
          <div class="t">${l.title}<div class="muted" style="font-size:12px;font-family:monospace">${esc(l.chars)}</div>
          <div class="muted" style="font-size:12px">${st ? `Best: ${st.bestWpm} WPM · ${st.bestAcc} %` : tr('Neu', 'New')}</div></div></div>`;
      }).join('')}</div>
      <h2 style="margin-top:28px">${tr('Eigene Texte', 'Custom texts')}</h2>
      <div class="grid g3">${store.data.customTexts.map((t) => `<div class="card lesson" data-custom="${t.id}">
          <div class="num">📄</div>
          <div class="t">${esc(t.title)}<div class="muted" style="font-size:12px">${t.text.length} ${tr('Zeichen', 'characters')} · ${Math.round((t.pos / t.text.length) * 100)} %</div></div>
          <button class="btn ghost" data-del="${t.id}" title="${tr('Löschen', 'Delete')}">✕</button></div>`).join('')}</div>
      <div class="card" style="margin-top:12px">
        <input id="ctTitle" class="input" placeholder="${tr('Titel (optional)', 'Title (optional)')}" style="width:100%;margin-bottom:8px">
        <textarea id="ctText" class="input" rows="5" placeholder="${tr('Text hier einfügen – oder eine .txt-Datei laden', 'Paste text here – or load a .txt file')}" style="width:100%"></textarea>
        <div class="row" style="margin-top:8px">
          <button class="btn" id="ctAdd">${tr('Text hinzufügen', 'Add text')}</button>
          <label class="btn ghost">${tr('.txt laden', 'Load .txt')}<input type="file" id="ctFile" accept=".txt,.md,text/plain" hidden></label>
          <span class="muted" style="font-size:12px">${tr('Nicht tippbare Zeichen werden entfernt, „Anführungszeichen“ und Gedankenstriche umgewandelt.', 'Untypeable characters are removed, “quotation marks” and dashes are converted.')}</span>
        </div>
      </div>`;
    view.querySelectorAll('.lesson[data-i]').forEach((el) => {
      el.onclick = () => { const i = +el.dataset.i; if (lessonUnlocked(i)) startLesson(i); };
    });
    view.querySelectorAll('.lesson[data-boss]').forEach((el) => {
      el.onclick = () => { const b = +el.dataset.boss; if (bossUnlocked(BOSSES[b])) startBoss(b); };
    });
    view.querySelectorAll('.lesson[data-code]').forEach((el) => { el.onclick = () => startCode(+el.dataset.code); });
    view.querySelectorAll('.lesson[data-custom]').forEach((el) => { el.onclick = () => startCustom(el.dataset.custom); });
    view.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        if (!confirm(tr('Diesen Text löschen?', 'Delete this text?'))) return;
        store.data.customTexts = store.data.customTexts.filter((t) => t.id !== b.dataset.del);
        store.save(); views.lessons();
      };
    });
    $('#ctAdd').onclick = () => { if (addCustomText($('#ctTitle').value, $('#ctText').value)) views.lessons(); };
    $('#ctFile').onchange = async (e) => {
      const f = e.target.files[0];
      if (f && addCustomText(f.name.replace(/\.\w+$/, ''), await f.text())) views.lessons();
    };
  },

  game() { startGame(); },

  stats() {
    kbWrap.classList.remove('hidden');
    const ks = store.data.keyStats;
    const m = [];
    for (const [ch, s] of Object.entries(ks)) {
      const t = CHAR_MAP.get(ch);
      if (!t || s.hits + s.misses < 3) continue;
      const err = s.misses / (s.hits + s.misses);
      const hue = Math.max(0, 130 - err * 900); // grün → rot
      m.push([t.code, `hsl(${hue} 85% 50%)`]);
    }
    leds.set(m);
    fingerHint.textContent = tr('Heatmap: grün = sicher, rot = viele Fehler', 'Heatmap: green = confident, red = many errors');
    const h = store.data.history.slice(-40);
    const maxW = Math.max(30, ...h.map((x) => x.wpm));
    const pts = h.map((x, i) => `${(i / Math.max(1, h.length - 1)) * 600},${120 - (x.wpm / maxW) * 110}`).join(' ');
    view.innerHTML = `<h1>${tr('Statistik', 'Stats')}</h1><h2>${tr('Dein Fortschritt', 'Your progress')}</h2>
      <div class="grid g3">
        <div class="card" style="grid-column:span 2"><div class="caps muted" style="font-size:11px">${tr(`WPM-Verlauf (letzte ${h.length} Runden)`, `WPM history (last ${h.length} rounds)`)}</div>
          <svg viewBox="0 0 600 125" style="width:100%;height:140px">${h.length > 1 ? `<polyline points="${pts}" fill="none" stroke="#ff5a1f" stroke-width="2.5"/>` : ''}
          <text x="0" y="10" fill="#8b8b93" font-size="10">${maxW} WPM</text></svg></div>
        <div class="card"><div class="caps muted" style="font-size:11px">${tr('Schwächste Tasten', 'Weakest keys')}</div>
          <div style="font-size:28px;font-family:monospace;margin-top:10px">${store.weakChars().join(' ') || '–'}</div></div>
      </div>
      <h2 style="margin-top:24px">${tr('Fortschritt pro Taste', 'Progress per key')}</h2>
      <div class="card"><div id="keyPick" class="row" style="flex-wrap:wrap;gap:6px"></div>
        <div id="keyChart" style="margin-top:12px"></div>
        <p class="muted" style="font-size:12px">${tr('Tipp: Klicke auf eine Taste der Bildschirmtastatur. Rot = Fehlerquote, Orange = Zeit pro Anschlag.', 'Tip: Click a key on the on-screen keyboard. Red = error rate, orange = time per keystroke.')}</p></div>
      <h2 style="margin-top:24px">Highscores</h2>
      <div class="card">${highscoreOverview()}</div>
      <h2 style="margin-top:24px">Achievements</h2>
      <div class="grid g4">${ACHIEVEMENTS.map((a) => `<div class="card achv ${store.data.achievements[a.id] ? '' : 'locked'}">
        <div class="i">${a.icon}</div><div><b>${a.title}</b><div class="muted" style="font-size:12px">${a.desc}</div></div></div>`).join('')}</div>`;
    renderKeyProgress();
    view.querySelectorAll('[data-hs]').forEach((el) => {
      el.onclick = () => {
        const box = $('#hsDetail');
        const open = box.dataset.mode === el.dataset.hs;
        box.dataset.mode = open ? '' : el.dataset.hs;
        box.innerHTML = open ? '' : `<h3 style="margin-top:14px">${modeLabel(el.dataset.hs)}</h3>${highscoreTable(el.dataset.hs)}`;
      };
    });
  },

  settings() {
    kbWrap.classList.add('hidden');
    const s = store.data.settings;
    view.innerHTML = `<h1>${tr('Einstellungen', 'Settings')}</h1><h2>App & Hardware</h2>
      <div class="card row" style="margin-bottom:14px;gap:12px;flex-wrap:wrap">
        <label for="sLang"><b>Sprache / Language</b></label>
        <select id="sLang" class="input">${options(LANGS, lang)}</select>
        <label for="sTextLang" style="margin-left:12px"><b>${tr('Übungstexte', 'Practice texts')}</b></label>
        <select id="sTextLang" class="input">${options({ auto: tr('wie Oberfläche', 'same as interface'), ...LANGS }, textLangPref)}</select>
      </div>
      <div class="card row" style="margin-bottom:14px;gap:12px;flex-wrap:wrap">
        <label for="sLayout"><b>${tr('Tastaturlayout', 'Keyboard layout')}</b></label>
        <select id="sLayout" class="input">${options(Object.fromEntries(Object.entries(LAYOUTS).map(([k, L]) => [k, L.name])), layoutId)}</select>
        <label for="sGeo" style="margin-left:12px"><b>${tr('Bauform', 'Form factor')}</b></label>
        <select id="sGeo" class="input">${options({ auto: tr(`automatisch (${GEOMETRIES[LAYOUT.geometry].name})`, `automatic (${GEOMETRIES[LAYOUT.geometry].name})`), iso: 'ISO', ansi: 'ANSI' }, geometryPref)}</select>
        <button class="btn ghost" id="sDetect">${tr('Vom System übernehmen', 'Detect from system')}</button>
        <p class="muted" style="flex-basis:100%;margin:0">${tr(
          'Das Layout muss zu dem passen, was im Betriebssystem eingestellt ist. ISO hat eine kleine Taste neben der linken Shift-Taste und ein hohes Enter, ANSI nicht. Der Fortschritt gilt für alle Layouts gemeinsam.',
          'The layout must match what is set in your operating system. ISO has a small key next to the left Shift and a tall Enter, ANSI does not. Progress is shared across all layouts.')}</p>
      </div>
      <div class="grid g3">
        <div class="card">
          <h3>Training</h3>
          <label class="toggle"><input type="checkbox" id="sLed" ${s.led ? 'checked' : ''}> ${tr('Nächste Taste beleuchten', 'Light up next key')}</label>
          <label class="toggle"><input type="checkbox" id="sFc" ${s.fingerColors ? 'checked' : ''}> ${tr('Fingerfarben anzeigen', 'Show finger colors')}</label>
          <label class="toggle"><input type="checkbox" id="sSnd" ${s.sound ? 'checked' : ''}> Sound</label>
          <label class="toggle"><input type="checkbox" id="sGhost" ${s.ghost !== false ? 'checked' : ''}> ${tr('Geist (beste Runde läuft mit)', 'Ghost (best run races along)')}</label>
          <label class="toggle">${tr('Tagesziel', 'Daily goal')} <input type="number" id="sGoal" min="1" max="120" value="${s.dailyGoal}" style="width:60px"> ${tr('Minuten', 'minutes')}</label>
        </div>
        <div class="card" style="grid-column:span 2">
          <h3>ANVIL LEDs</h3>
          <p class="muted">${tr(`Die nächste Taste leuchtet in der Farbe des zuständigen Fingers, bei einem Fehler blinkt sie kurz rot.
          Beim Ausschalten oder Schließen der App kommt deine normale Beleuchtung zurück.
          Einmal „Tastatur verbinden“ und die Ausgabe einschalten – danach verbindet sich die App bei jedem Start selbst.
          Die übrigen Knöpfe dienen nur der Fehlersuche.`, `The next key lights up in the color of the finger responsible for it, and briefly flashes red on a mistake.
          When you switch the output off or close the app, your normal lighting comes back.
          Click “Connect keyboard” once and switch the output on – after that the app connects by itself on every start.
          The other buttons are only for troubleshooting.`)}</p>
          <div class="row"><button class="btn" id="hidConnect">${tr('Tastatur verbinden', 'Connect keyboard')}</button>
          <button class="btn ghost" id="hidProbe">${tr('Kanal prüfen', 'Check channel')}</button>
          <button class="btn ghost" id="hidKeyTest">${tr('Tastentest (A blau)', 'Key test (A blue)')}</button>
          <button class="btn ghost" id="hidMapTest">${tr('Zuordnung prüfen', 'Check mapping')}</button>
          <button class="btn ghost" id="hidWalk">${tr('Lauflicht (alle Tasten)', 'Chase light (all keys)')}</button>
          <button class="btn ghost" id="hidStatus">Status</button>
          <label class="toggle"><input type="checkbox" id="hidOn" ${hid.enabled ? 'checked' : ''}> ${tr('LED-Ausgabe an Tastatur senden', 'Send LED output to keyboard')}</label></div>
          <pre id="hidInfo">${hid.device ? JSON.stringify(hid.info(), null, 2) : hid.supported ? tr('Nicht verbunden.', 'Not connected.') : tr('WebHID nicht verfügbar.', 'WebHID not available.')}</pre>
        </div>
        <div class="card">
          <h3>${tr('Updates', 'Updates')}</h3>
          <label class="toggle"><input type="checkbox" id="sUpd" ${s.updateCheck !== false ? 'checked' : ''}> ${tr('Einmal am Tag nach neuer Version suchen', 'Check for a new version once a day')}</label>
          <p class="muted" style="font-size:12px">${tr('Fragt nur GitHub nach der neuesten Version. Es wird nichts automatisch installiert.', 'Only asks GitHub for the latest version. Nothing is installed automatically.')}</p>
          <div class="row"><button class="btn ghost" id="updNow">${tr('Jetzt prüfen', 'Check now')}</button></div>
          <p class="muted" id="updInfo" style="font-size:12px"></p>
        </div>
        <div class="card">
          <h3>${tr('Daten', 'Data')}</h3>
          <p class="muted">${tr('Fortschritt wird lokal gespeichert.', 'Progress is stored locally.')}</p>
          <button class="btn ghost" id="reset">${tr('Fortschritt zurücksetzen', 'Reset progress')}</button>
        </div>
      </div>`;
    $('#sUpd').onchange = (e) => { s.updateCheck = e.target.checked; store.save(); };
    $('#updNow').onclick = async () => {
      const info = $('#updInfo');
      info.textContent = tr('Prüfe …', 'Checking …');
      try {
        const r = await checkForUpdate();
        if (r.newer) { info.innerHTML = `${tr('Neue Version', 'New version')} <b>${esc(r.latest)}</b> – <a href="${esc(r.url)}" target="_blank">${tr('zur Download-Seite', 'go to download page')}</a>`; }
        else if (r.offline) info.textContent = tr(`Installiert: ${r.current} (Testbetrieb, keine Abfrage)`, `Installed: ${r.current} (test mode, no request)`);
        else info.textContent = tr(`Du hast die neueste Version (${r.current}).`, `You have the latest version (${r.current}).`);
      } catch (err) {
        info.textContent = tr('Prüfung fehlgeschlagen: ', 'Check failed: ') + err.message;
      }
    };
    $('#sLang').onchange = (e) => setLang(e.target.value);
    $('#sTextLang').onchange = (e) => setTextLang(e.target.value);
    $('#sLayout').onchange = (e) => setLayout(e.target.value);
    $('#sGeo').onchange = (e) => setGeometry(e.target.value);
    $('#sDetect').onclick = async () => {
      const id = await detectLayout();
      if (!id) toast(tr('Nicht erkannt', 'Not detected'), tr('Das Layout des Systems ließ sich nicht bestimmen – bitte von Hand wählen.', 'Could not determine the system layout – please pick it by hand.'));
      else if (id === layoutId) toast(tr('Passt schon', 'Already set'), LAYOUTS[id].name);
      else setLayout(id);
    };
    const bind = (id, key) => { $(id).onchange = (e) => { s[key] = e.target.checked; store.save(); applyFingerColors(); }; };
    bind('#sLed', 'led'); bind('#sFc', 'fingerColors'); bind('#sSnd', 'sound'); bind('#sGhost', 'ghost');
    $('#sGoal').onchange = (e) => { s.dailyGoal = Math.max(1, +e.target.value || 10); store.save(); };
    $('#hidOn').onchange = async (e) => {
      if (e.target.checked && !hid.device) {
        e.target.checked = false;
        $('#hidInfo').textContent = tr('Bitte zuerst "Tastatur verbinden".', 'Please "Connect keyboard" first.');
        return;
      }
      hid.autoOn = e.target.checked;
      await hid.setEnabled(e.target.checked);
    };
    $('#hidConnect').onclick = async () => {
      try { $('#hidInfo').textContent = JSON.stringify(await hid.connect(), null, 2); }
      catch (err) { $('#hidInfo').textContent = tr('Fehler: ', 'Error: ') + err.message; }
    };
    $('#hidProbe').onclick = async () => {
      $('#hidInfo').textContent = tr('Frage Tastatur ab …', 'Querying keyboard …');
      try { $('#hidInfo').textContent = JSON.stringify(await hid.probe(), null, 2); }
      catch (err) { $('#hidInfo').textContent = tr('Fehler: ', 'Error: ') + err.message; }
    };
    $('#hidStatus').onclick = () => { $('#hidInfo').textContent = JSON.stringify(hid.status(), null, 2); };
    $('#hidKeyTest').onclick = async () => {
      if (!hid.device) { $('#hidInfo').textContent = tr('Bitte zuerst die Tastatur verbinden.', 'Please connect the keyboard first.'); return; }
      const info = $('#hidInfo');
      hid.log.length = 0;
      try { info.textContent = await hid.keyTest((q) => confirm(q), (t) => { info.textContent = t; }); }
      catch (err) { info.textContent = tr('Fehler: ', 'Error: ') + err.message + '\n\n' + hid.rawLog(20); }
    };
    $('#hidWalk').onclick = async () => {
      if (!hid.device) { $('#hidInfo').textContent = tr('Bitte zuerst die Tastatur verbinden.', 'Please connect the keyboard first.'); return; }
      const info = $('#hidInfo');
      try { info.textContent = await hid.walkTest((t) => { info.textContent = t; }); }
      catch (err) { info.textContent = tr('Fehler: ', 'Error: ') + err.message + '\n\n' + hid.rawLog(20); }
    };
    $('#hidMapTest').onclick = async () => {
      if (!hid.device) { $('#hidInfo').textContent = tr('Bitte zuerst die Tastatur verbinden.', 'Please connect the keyboard first.'); return; }
      const info = $('#hidInfo');
      info.textContent = tr('Esc, F, J und Pfeil rechts leuchten jetzt 4 Sekunden weiß …', 'Esc, F, J and Right arrow now light up white for 4 seconds …');
      try { info.textContent = await hid.mapTest(); }
      catch (err) { info.textContent = tr('Fehler: ', 'Error: ') + err.message + '\n\n' + hid.rawLog(20); }
    };
    $('#reset').onclick = () => { if (confirm(tr('Wirklich den gesamten Fortschritt löschen?', 'Really delete all progress?'))) { store.reset(); renderRank(); go('home'); } };
  },
};

function homeRowGlow() {
  if (!store.data.settings.led) return leds.clear();
  leds.set(['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'].map((c) => [c, FINGERS[KEY_BY_CODE.get(c).f].color]));
}

// ---------- Funkenregen (Spielmodus) ----------
let gameLoop = null;
function stopGame() { if (gameLoop) cancelAnimationFrame(gameLoop); gameLoop = null; activeHandler = null; }

function startGame() {
  kbWrap.classList.remove('hidden');
  view.classList.add('fill');
  const maxLesson = LESSONS.reduce((m, l, i) => (store.data.lessons[l.id] ? i : m), 0);
  view.innerHTML = `<div class="row" style="justify-content:space-between">
      <div><h1>${tr('Funkenregen', 'Spark Rain')}</h1><h2>${tr('Tippe die Wörter, bevor sie auf den Amboss fallen', 'Type the words before they hit the anvil')} · Highscore ${fmt(store.data.gameHigh || 0)}</h2></div>
      <div class="hud"><div>${tr('Punkte', 'Points')}<b id="gScore">0</b></div><div>${tr('Leben', 'Lives')}<b id="gLives">❤❤❤</b></div><div>${tr('Stufe', 'Level')}<b id="gLvl">1</b></div></div>
    </div>
    <div class="arena" id="arena"><div class="floor"></div>
      <div class="overlay" id="ov"><div><h1>${tr('Bereit?', 'Ready?')}</h1><p class="muted">${tr('Leertaste zum Starten', 'Press Space to start')}</p></div></div></div>`;
  const arena = $('#arena');
  let pool = gameWords(maxLesson), pi = 0;
  let words = [], buf = '', score = 0, lives = 3, lvl = 1, spawnT = 0, running = false, lastT = 0, typed = 0;

  function spawn() {
    const text = pool[pi++ % pool.length];
    const el = document.createElement('div');
    el.className = 'word';
    arena.appendChild(el);
    const x = 20 + Math.random() * Math.max(0, arena.clientWidth - 40 - text.length * 14);
    words.push({ text, el, x, y: -30, v: 22 + lvl * 7 + Math.random() * 10 });
  }
  function target() {
    return buf ? words.filter((w) => w.text.startsWith(buf)).sort((a, b) => b.y - a.y)[0] : null;
  }
  function sparks(x, y) {
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('div');
      s.className = 'spark';
      arena.appendChild(s);
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 50;
      s.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`, opacity: 0 }], { duration: 500, easing: 'ease-out' });
      s.style.left = x + 'px'; s.style.top = y + 'px';
      setTimeout(() => s.remove(), 500);
    }
  }
  function draw() {
    const t = target();
    for (const w of words) {
      const n = w === t ? buf.length : 0;
      w.el.innerHTML = `<span class="hit">${w.text.slice(0, n)}</span>${w.text.slice(n)}`;
      w.el.classList.toggle('target', w === t);
      w.el.style.transform = `translate(${w.x}px, ${w.y}px)`;
    }
    $('#gScore').textContent = score;
    $('#gLives').textContent = '❤'.repeat(lives) || '–';
    $('#gLvl').textContent = lvl;
    const next = t ? t.text[buf.length] : words.sort((a, b) => b.y - a.y)[0]?.text[0];
    showTarget(next ?? null);
  }
  function tick(ts) {
    const dt = Math.min(0.05, (ts - lastT) / 1000 || 0); lastT = ts;
    spawnT -= dt;
    if (spawnT <= 0) { spawn(); spawnT = Math.max(0.9, 3 - lvl * 0.25); }
    const floor = arena.clientHeight - 34;
    for (const w of [...words]) {
      w.y += w.v * dt;
      if (w.y > floor) {
        w.el.remove(); words = words.filter((x) => x !== w);
        lives--; buf = ''; beep(110, 0.25, 0.06);
        leds.flash(ROWS.flat().map((k) => k.code), '#ff2020', 300);
        if (lives <= 0) return gameOver();
      }
    }
    draw();
    gameLoop = requestAnimationFrame(tick);
  }
  function gameOver() {
    running = false; stopGame(); showTarget(null);
    const best = score > store.data.gameHigh;
    if (best) store.data.gameHigh = score;
    const xp = Math.round(score / 10);
    store.data.xp += xp;
    store.touchStreak(1);
    if (score >= 500) unlock('game500');
    store.save(); renderRank();
    arena.insertAdjacentHTML('beforeend', `<div class="overlay"><div><h1>${best ? tr('Neuer Highscore!', 'New high score!') : 'Game Over'}</h1>
      <p>${tr(`${fmt(score)} Punkte · +${xp} XP · ${typed} Wörter`, `${fmt(score)} points · +${xp} XP · ${typed} word${typed === 1 ? '' : 's'}`)}</p><p class="muted">${tr('Leertaste für neue Runde', 'Press Space for a new round')}</p></div></div>`);
    activeHandler = (e) => { if (e.key === ' ') startGame(); };
  }

  activeHandler = (e) => {
    if (!running) {
      if (e.key === ' ') { running = true; $('#ov').remove(); lastT = performance.now(); gameLoop = requestAnimationFrame(tick); }
      return;
    }
    if (e.key === 'Escape') { stopGame(); return go('home'); }
    if (e.key === 'Backspace') { buf = buf.slice(0, -1); return; }
    const ch = charFromEvent(e);
    if (!ch || ch === ' ') return;
    const nb = buf + ch;
    if (words.some((w) => w.text.startsWith(nb))) {
      buf = nb; beep(600, 0.02, 0.015);
      const done = words.find((w) => w.text === buf);
      if (done) {
        sparks(done.x + done.text.length * 7, done.y + 14);
        done.el.remove(); words = words.filter((w) => w !== done);
        score += done.text.length * 10 * lvl; typed++; buf = '';
        if (typed % 8 === 0) { lvl++; toast(tr('Stufe ', 'Level ') + lvl, tr('Die Funken fallen schneller!', 'The sparks fall faster!')); }
        beep(1000, 0.06, 0.03);
      }
    } else {
      leds.flash([e.code], '#ff2020', 200); beep(140, 0.08, 0.04);
    }
  };
}

// ---------- Navigation ----------
let current = 'home';
function go(name) {
  if (current === 'game') stopGame();
  view.classList.remove('fill');
  activeHandler = null;
  current = name;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  views[name]();
}
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => { b.blur(); go(b.dataset.view); }));

renderKeyboard();
renderRank();
go('home');
autoUpdateCheck();

// Beim ersten Start das Layout des Systems übernehmen (lädt neu, wenn es vom Vorschlag abweicht).
if (!layoutChosen) {
  detectLayout().then((id) => { if (id) setLayout(id, id !== layoutId); });
}
