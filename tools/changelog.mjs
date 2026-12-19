#!/usr/bin/env node
// Pflegt CHANGELOG.md aus der Git-Historie.
//
//   node tools/changelog.mjs v0.2.0                     Abschnitt für v0.2.0 einfügen (Commits seit dem vorherigen v-Tag)
//   node tools/changelog.mjs v0.2.0 --notes notes.md    zusätzlich den Abschnitt als Release-Text in notes.md schreiben
//   node tools/changelog.mjs --all                      CHANGELOG.md aus allen vorhandenen v-Tags neu aufbauen
//
// Übernommen wird die erste Zeile jeder Commit-Nachricht. Commits, die mit "CHANGELOG" beginnen
// oder "[skip changelog]" enthalten, werden ausgelassen. Gibt es den Abschnitt schon, wird er ersetzt.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const FILE = 'CHANGELOG.md';
const HEADER = `# Changelog

Alle Änderungen pro Version / All notable changes per release.
Dieser Abschnitt wird bei jedem Tag \`v*\` automatisch aus den Commit-Nachrichten erzeugt (\`tools/changelog.mjs\`).
`;

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const REPO = (() => {
  try { return git('remote', 'get-url', 'origin').replace(/\.git$/, '').replace(/^git@github\.com:/, 'https://github.com/'); } catch { return ''; }
})();

// Alle v-Tags, nach Version sortiert (älteste zuerst)
const allTags = () => git('tag', '-l', 'v*', '--sort=v:refname').split('\n').filter(Boolean);

function previousTag(tag) {
  try { return git('describe', '--tags', '--abbrev=0', '--match', 'v*', `${tag}^`); } catch { return null; }
}

function section(tag) {
  const prev = previousTag(tag);
  const range = prev ? `${prev}..${tag}` : tag;
  const date = git('log', '-1', '--format=%cs', tag);
  const items = git('log', range, '--no-merges', '--format=%s%x09%h')
    .split('\n').filter(Boolean)
    .map((l) => l.split('\t'))
    .filter(([s]) => !/^changelog\b/i.test(s) && !s.includes('[skip changelog]'))
    .map(([s, h]) => `- ${s}${REPO ? ` ([${h}](${REPO}/commit/${h}))` : ` (${h})`}`);
  const compare = REPO && prev ? `\n\n[Alle Änderungen / Full diff](${REPO}/compare/${prev}...${tag})` : '';
  return `## [${tag}] – ${date}\n\n${items.join('\n') || '- Keine Änderungen / No changes'}${compare}\n`;
}

// Abschnitt einfügen oder ersetzen; neue Tags landen oben
function upsert(text, tag, body) {
  const parts = text.split(/(?=^## \[)/m);
  const head = parts.shift();
  const i = parts.findIndex((p) => p.startsWith(`## [${tag}]`));
  if (i >= 0) parts[i] = body + '\n';
  else parts.unshift(body + '\n');
  return (head.trimEnd() + '\n\n' + parts.join('')).trimEnd() + '\n';
}

const args = process.argv.slice(2);
let text = existsSync(FILE) && !args.includes('--all') ? readFileSync(FILE, 'utf8') : HEADER;

if (args.includes('--all')) {
  for (const t of allTags()) text = upsert(text, t, section(t));
  writeFileSync(FILE, text);
  console.log(`${FILE}: ${allTags().length} Versionen`);
} else {
  const tag = args.find((a) => !a.startsWith('--'));
  if (!tag) { console.error('Aufruf: node tools/changelog.mjs <tag> [--notes datei] | --all'); process.exit(1); }
  const body = section(tag);
  writeFileSync(FILE, upsert(text, tag, body));
  const n = args.indexOf('--notes');
  if (n >= 0) writeFileSync(args[n + 1], body.replace(/^## .*\n\n/, ''));
  console.log(body);
}
