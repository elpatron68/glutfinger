// Lektionen & Textgenerator
import { tr, textLang } from './i18n.js';
import { CHAR_MAP, KEY_BY_CODE, keyCap, adaptText } from './layout.js';

const WORDS_DE = `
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

const SENTENCES_DE = [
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

// Englische Wortliste: nach Lektionsstufen sortiert, damit schon die frühen Stufen
// (nur Grundreihe, dann + g h, + e i, + r u …) genug echte Wörter finden.
const WORDS_EN = `
as ad add adds dad dads sad fad fads sass
ask asks all fall falls salad salads flask lad lads lass alas skald flak
has had half gas flag flags glad hall halls shall dash hash flash glass lag sag hag gag
he she is if did kid kids like life file side slide field shield idea sea see seed feel deal
heal head lead leaf dish fish hide high skill fake lake sake shake jail age egg leg less self else
our sure rule red read rug fire fur hire user far real hard dark rush free here rare rise ride
fear hear dear large rage fridge drag grass safe use used dried hurl surf rider
the that it at this first test start light right size zeal haze trust tree eat great heart taste
their there these three true truth fist gift lift tie tired sit hit fit kit late gate state stage
street strike still dust just jet zest third hurt after fight sheet
two who work world word would hot tool sword wood forge go good old told so do to too how low slow
show row grow flow glow hold gold door floor whole worker words water allow follow wire write wrist
fork folk look took hook tower other sort short story fold forest load road
quiet quite put part pot up top quest pour power paper press step pull push stop drop spot sport
sharp spark ship shop speak keep deep help pipe quote squad equal group place sleep simple people
come make much metal time home more most smith hammer camp case cold clear coal care class clock
team match mark mild milk magic music some same small could school might cast mold claw
anvil iron and in on one not new now no can then than when been best both blow board bench brave
never even ever over seven bend bent bring brown bad bed big black blade burn but bold bone born
brick open ten men win wind winter answer an into know long only thing think under until want
again also because before between from give have little should such through what
where which while with without wrong down turn learn finger train strong steel heavy shape
yes you your yard year yet young yellow fix box six next text sky key day may way say play type
lazy fox axe wax mix extra every very many style energy system body copy easy happy daily
`.trim().split(/\s+/);

const SENTENCES_EN = [
  'The smith strikes the hot iron on the anvil.',
  'Practice makes perfect, even when typing.',
  'The quick brown fox jumps over the lazy dog.',
  'Pack my box with five dozen liquor jugs.',
  'Keep your fingers relaxed on the home row.',
  'Every keystroke counts, and so does every second.',
  'Today I type faster than I did yesterday.',
  'How vexingly quick daft zebras jump!',
  'With calm hands, the words flow best.',
  'A single spark is enough to light the fire.',
];

// Übungssprache und Layout: Wörter und Sätze werden an das Layout angepasst
// (z. B. ä → ae auf US-Tastaturen), Unmögliches fliegt raus.
const adaptList = (list) => [...new Set(list.map(adaptText).filter((w) => w.trim()))];
const WORDS = adaptList(textLang === 'en' ? WORDS_EN : WORDS_DE);
const SENTENCES = adaptList(textLang === 'en' ? SENTENCES_EN : SENTENCES_DE);

// Lektionen sind über physische Tasten festgelegt – welche Zeichen sie freischalten,
// bestimmt das Layout (Grundstellung links: asdf auf QWERTZ, arst auf Colemak, aoeu auf Dvorak).
const charOf = (code) => KEY_BY_CODE.get(code)?.n ?? '';
const NAMED = { ',': tr('Komma', 'comma'), '.': tr('Punkt', 'period'), '-': tr('Bindestrich', 'hyphen') };
const showChar = (c) => NAMED[c] ?? (c !== 'ß' && /\p{L}/u.test(c) ? c.toUpperCase() : c);
/** "G & H" bzw. "Q, P, Ü, Ä" */
function charList(codes) {
  const cs = codes.map(charOf).filter(Boolean).map(showChar);
  return cs.length === 2 ? cs.join(' & ') : cs.join(', ');
}
function keyLesson(id, prefix, codes, hint) {
  const cs = codes.split(' ');
  return { id, title: prefix ? `${prefix}: ${charList(cs)}` : null, adds: cs.map(charOf).join(''), hint };
}

// Satzzeichen-Lektion: nur, was ohne AltGr erreichbar ist
const SYMBOLS = [...'!?;:"()/&%$=+#*_'].filter((c) => CHAR_MAP.get(c) && !CHAR_MAP.get(c).altgr).join('');

// Jede Lektion schaltet neue Zeichen frei (kumulativ).
export const LESSONS = [
  { ...keyLesson('home-l', null, 'KeyA KeyS KeyD KeyF'), title: tr('Grundstellung links', 'Home row: left hand'),
    hint: tr(`Zeigefinger auf ${keyCap('KeyF')} – die Erhebung fühlen.`, `Left index finger on ${keyCap('KeyF')} – feel the bump.`) },
  { ...keyLesson('home-r', null, 'KeyJ KeyK KeyL Semicolon'), title: tr('Grundstellung rechts', 'Home row: right hand'),
    hint: tr(`Zeigefinger auf ${keyCap('KeyJ')} – auch hier die Erhebung.`, `Right index finger on ${keyCap('KeyJ')} – feel the bump here too.`) },
  keyLesson('gh', tr('Zeigefinger', 'Index fingers'), 'KeyG KeyH', tr('Zeigefinger kurz zur Mitte strecken, dann zurück.', 'Stretch the index finger briefly toward the middle, then back.')),
  keyLesson('ei', tr('Obere Reihe', 'Top row'), 'KeyE KeyI', tr('Mittelfinger nach oben.', 'Middle fingers reach up.')),
  keyLesson('ru', tr('Obere Reihe', 'Top row'), 'KeyR KeyU', tr('Zeigefinger nach oben.', 'Index fingers reach up.')),
  keyLesson('tz', tr('Obere Reihe', 'Top row'), 'KeyT KeyY', tr('Zeigefinger schräg nach oben zur Mitte.', 'Index fingers reach diagonally up toward the middle.')),
  keyLesson('wo', tr('Obere Reihe', 'Top row'), 'KeyW KeyO', tr('Ringfinger nach oben.', 'Ring fingers reach up.')),
  keyLesson('qp', tr('Kleine Finger', 'Little fingers'), 'KeyQ KeyP BracketLeft Quote', tr('Kleine Finger strecken – Rest bleibt liegen.', 'Stretch the little fingers – the rest stay in place.')),
  keyLesson('cm', tr('Untere Reihe', 'Bottom row'), 'KeyC KeyM Comma', tr('Finger leicht nach unten einrollen.', 'Curl your fingers slightly downward.')),
  keyLesson('vn', tr('Untere Reihe', 'Bottom row'), 'KeyV KeyB KeyN Period', tr('Zeigefinger nach unten.', 'Index fingers reach down.')),
  keyLesson('xy', tr('Untere Reihe', 'Bottom row'), 'KeyX KeyZ Minus Slash', tr('Ring- und kleine Finger nach unten.', 'Ring and little fingers reach down.')),
  { id: 'caps', title: tr('Großbuchstaben', 'Capital letters'), adds: 'CAPS', hint: tr('Shift immer mit der Gegenhand drücken!', 'Always press Shift with the opposite hand!') },
  { id: 'nums', title: tr('Zahlenreihe', 'Number row'), adds: '1234567890', hint: tr('Von der Grundreihe aus hochgreifen, dann zurück.', 'Reach up from the home row, then return.') },
  { id: 'symbols', title: tr('Satzzeichen & Symbole', 'Punctuation & symbols'), adds: SYMBOLS, hint: tr('Shift mit der Gegenhand.', 'Shift with the opposite hand.') },
  { id: 'sentences', title: tr('Ganze Sätze', 'Full sentences'), adds: 'SENT', hint: tr('Jetzt alles zusammen – Rhythmus vor Tempo.', 'Now everything together – rhythm before speed.') },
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
    // Großschreiben nur, wenn das Layout den Großbuchstaben hat (auf CH gibt Shift+ö ein é)
    if (caps && Math.random() < 0.35 && CHAR_MAP.has(w[0].toUpperCase())) w = w[0].toUpperCase() + w.slice(1);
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
