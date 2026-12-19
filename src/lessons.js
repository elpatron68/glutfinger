// Lektionen & Textgenerator

const WORDS = `
der die das und ist ein eine nicht sich mit auf für als auch von dem den des bei aus nach wie war hat
sie er es wir ihr ich du man noch nur schon sehr mehr hier dann denn doch so wenn weil aber oder
alle als also an da dass dir dich mir mich sein seine haben habe werden wird kann muss soll will
jahr zeit tag haus hand land stadt welt leben jahre seite frage arbeit kind kinder frau mann leute
alles anders immer wieder heute gestern morgen jetzt bald lange kurz gut neu alt groß klein hoch
ja nein sagen gehen kommen sehen geben finden denken stehen liegen halten lassen fallen nehmen
lesen laden lassen fragen lachen sagen salz glas gas jagd kalk lack saal see fass dass falls
hallo halle allee alge sage lage klage sache fall half kahl aal ahle adel edel esel feld held geld
fee kaffee tee idee seife leise reise riese wiese diese weise eisen kegel gesell dreh ehre
fest gast hast last rast test welt wert stern ernst kreis klasse straße strasse treffen tritt
regel regen segel ziel zug zelt herz kurz witz satz platz netz putz sitz tanz ganz glanz
ofen oder ort post rost sport tor wort wolke woche wasser welle wette wolf
quelle quote papier puppe tipp opa park pause preis ruhe rot rund ruf uhr und unter uns
bauer baum blau brot bild buch bunt nacht nase nebel name mond musik mutter vater
apfel ampel affe zahl zehn zwei drei vier fünf sechs sieben acht neun elf zwölf
über übung glück grün tür früh schön böse höhe öl käse bär äpfel mädchen
tastatur taste finger schreiben tippen anvil amboss hammer funke feuer eisen stahl schmied
`.trim().split(/\s+/);

const SENTENCES = [
  'Der Schmied schlägt das heiße Eisen auf dem Amboss.',
  'Übung macht den Meister, auch beim Tippen.',
  'Zwölf Boxkämpfer jagen Viktor quer über den großen Sylter Deich.',
  'Franz jagt im komplett verwahrlosten Taxi quer durch Bayern.',
  'Die Finger bleiben locker auf der Grundreihe liegen.',
  'Jeder Tastendruck zählt, jede Sekunde auch.',
  'Heute tippe ich schneller als gestern.',
  'Falsches Üben von Xylophonmusik quält jeden größeren Zwerg.',
  'Mit ruhigen Händen schreibt es sich am besten.',
  'Ein Funke genügt, um das Feuer zu entfachen.',
];

// Jede Lektion schaltet neue Zeichen frei (kumulativ).
export const LESSONS = [
  { id: 'home-l', title: 'Grundstellung links', adds: 'asdf', hint: 'Zeigefinger auf F – die Erhebung fühlen.' },
  { id: 'home-r', title: 'Grundstellung rechts', adds: 'jklö', hint: 'Zeigefinger auf J – auch hier die Erhebung.' },
  { id: 'gh', title: 'Zeigefinger: G & H', adds: 'gh', hint: 'Zeigefinger kurz zur Mitte strecken, dann zurück.' },
  { id: 'ei', title: 'Obere Reihe: E & I', adds: 'ei', hint: 'Mittelfinger nach oben.' },
  { id: 'ru', title: 'Obere Reihe: R & U', adds: 'ru', hint: 'Zeigefinger nach oben.' },
  { id: 'tz', title: 'Obere Reihe: T & Z', adds: 'tz', hint: 'Zeigefinger schräg nach oben zur Mitte.' },
  { id: 'wo', title: 'Obere Reihe: W & O', adds: 'wo', hint: 'Ringfinger nach oben.' },
  { id: 'qp', title: 'Kleine Finger: Q, P, Ü, Ä', adds: 'qpüä', hint: 'Kleine Finger strecken – Rest bleibt liegen.' },
  { id: 'cm', title: 'Untere Reihe: C, M, Komma', adds: 'cm,', hint: 'Finger leicht nach unten einrollen.' },
  { id: 'vn', title: 'Untere Reihe: V, B, N, Punkt', adds: 'vbn.', hint: 'Zeigefinger nach unten.' },
  { id: 'xy', title: 'Untere Reihe: X, Y, ß, Bindestrich', adds: 'xyß-', hint: 'Ring- und kleine Finger nach unten.' },
  { id: 'caps', title: 'Großbuchstaben', adds: 'CAPS', hint: 'Shift immer mit der Gegenhand drücken!' },
  { id: 'nums', title: 'Zahlenreihe', adds: '1234567890', hint: 'Von der Grundreihe aus hochgreifen, dann zurück.' },
  { id: 'symbols', title: 'Satzzeichen & Symbole', adds: '!?;:"()/&%$=+#*_', hint: 'Shift mit der Gegenhand.' },
  { id: 'sentences', title: 'Ganze Sätze', adds: 'SENT', hint: 'Jetzt alles zusammen – Rhythmus vor Tempo.' },
];

export function allowedChars(lessonIndex) {
  const set = new Set();
  let caps = false;
  for (let i = 0; i <= lessonIndex; i++) {
    const a = LESSONS[i].adds;
    if (a === 'CAPS') caps = true;
    else if (a !== 'SENT') for (const c of a) set.add(c);
  }
  return { set, caps };
}

const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Erzeugt einen Übungstext für eine Lektion (ca. `length` Zeichen). */
export function generateText(lessonIndex, length = 140) {
  const lesson = LESSONS[lessonIndex];
  if (lesson.adds === 'SENT') {
    const out = [];
    while (out.join(' ').length < length) out.push(rnd(SENTENCES));
    return out.join(' ');
  }
  const { set, caps } = allowedChars(lessonIndex);
  const fresh = [...(lesson.adds === 'CAPS' ? '' : lesson.adds)].filter((c) => /\p{L}/u.test(c));
  const words = WORDS.filter((w) => [...w].every((c) => set.has(c)));
  const freshWords = words.filter((w) => fresh.some((c) => w.includes(c)));
  const letters = [...set].filter((c) => /\p{L}/u.test(c));
  const extras = [...set].filter((c) => !/\p{L}/u.test(c));

  const parts = [];
  let len = 0;
  while (len < length) {
    let w;
    const r = Math.random();
    if (words.length >= 6 && r < 0.65) w = rnd(freshWords.length && Math.random() < 0.6 ? freshWords : words);
    else {
      // Pseudo-Wort aus erlaubten Buchstaben, neue Buchstaben bevorzugt
      const n = 2 + Math.floor(Math.random() * 4);
      w = '';
      for (let i = 0; i < n; i++) w += fresh.length && Math.random() < 0.45 ? rnd(fresh) : rnd(letters);
    }
    if (caps && Math.random() < 0.35) w = w[0].toUpperCase() + w.slice(1);
    // Neue Nicht-Buchstaben (Zahlen/Symbole) gezielt häufig üben, alte gelegentlich
    const freshExtras = [...lesson.adds].filter((c) => !/\p{L}/u.test(c));
    const pickFrom = freshExtras.length && Math.random() < 0.5 ? freshExtras : extras.length && Math.random() < 0.2 ? extras : null;
    if (pickFrom) {
      const e = rnd(pickFrom);
      if (/[0-9]/.test(e)) {
        const digits = pickFrom.filter((c) => /[0-9]/.test(c));
        w = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => rnd(digits)).join('');
      } else w = '()"'.includes(e) ? (e === '(' ? `(${w})` : e === '"' ? `"${w}"` : w + e) : w + e;
    }
    parts.push(w);
    len += w.length + 1;
  }
  return parts.join(' ');
}

/** Adaptiver Text: bevorzugt Wörter mit den schwächsten Tasten. */
export function generateWeakText(weakChars, length = 140) {
  if (!weakChars.length) return generateText(LESSONS.length - 1, length);
  const scored = WORDS.map((w) => ({ w, s: [...w].filter((c) => weakChars.includes(c)).length }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  const pool = scored.slice(0, 60).map((x) => x.w);
  const parts = [];
  let len = 0;
  while (len < length) {
    const w = pool.length && Math.random() < 0.75 ? rnd(pool) : rnd(weakChars).repeat(2) + rnd(weakChars);
    parts.push(w);
    len += w.length + 1;
  }
  return parts.join(' ');
}

export function gameWords(maxLessonIndex) {
  const { set } = allowedChars(Math.max(maxLessonIndex, 4));
  const ws = WORDS.filter((w) => w.length >= 3 && [...w].every((c) => set.has(c)));
  return shuffle(ws.length > 15 ? ws : WORDS.filter((w) => w.length <= 6));
}
