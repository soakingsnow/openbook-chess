// Compiles content/*.txt (courses) and data/eco/*.tsv (opening names) into JSON.
// Fails loudly on illegal moves or missing explanations, so a typo never ships.
import { Chess } from 'chess.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'src/data/generated');
fs.mkdirSync(out, { recursive: true });

/** Position identity: board + side to move + castling (en passant ignored). */
export const posKey = (fen) => fen.split(' ').slice(0, 3).join(' ');

const errors = [];

function setField(target, key, value) {
  const [name, lang] = key.split('.');
  if (lang) (target[name] ??= {})[lang] = value;
  else target[name] = value;
}

function parseMoves(text, where) {
  const chess = new Chess();
  const moves = [];
  const re = /\{([^}]*)\}|(\S+)/g;
  let m;
  while ((m = re.exec(text))) {
    if (m[1] !== undefined) {
      const parts = m[1].split('|').map((s) => s.trim());
      if (parts.length !== 2 || !parts[0] || !parts[1])
        errors.push(`${where}: comment needs "en | zh": {${m[1]}}`);
      if (!moves.length) errors.push(`${where}: comment before first move`);
      else moves.at(-1).note = { en: parts[0], zh: parts[1] };
      continue;
    }
    if (/^\d+\.+$/.test(m[2])) continue;
    try {
      const mv = chess.move(m[2]);
      moves.push({ san: mv.san, uci: mv.from + mv.to + (mv.promotion ?? '') });
    } catch {
      errors.push(`${where}: illegal move "${m[2]}" after ${chess.history().join(' ')}`);
      break;
    }
  }
  return moves;
}

function parseCourse(file) {
  const text = fs.readFileSync(path.join(root, 'content', file), 'utf8');
  const [head, ...blocks] = text.split(/^## .*$/m);
  const course = {};
  for (const line of head.split('\n')) {
    const m = line.match(/^([a-z.]+):\s*(.+)$/);
    if (m) setField(course, m[1], m[2].trim());
  }
  course.level = Number(course.level);
  course.match = course.match.split(';').map((s) => {
    const chess = new Chess();
    for (const mv of s.trim().split(/\s+/)) chess.move(mv);
    return posKey(chess.fen());
  });
  const inherited = new Map(); // move path -> note, shared between lines
  course.lines = blocks.map((block) => {
    const line = {};
    const body = [];
    for (const row of block.split('\n')) {
      const m = row.match(/^([a-z]+(?:\.[a-z]+)?):\s*(.+)$/);
      if (m) setField(line, m[1], m[2].trim());
      else body.push(row);
    }
    const where = `${file} / ${line.id}`;
    line.moves = parseMoves(body.join(' '), where);
    let key = '';
    line.moves.forEach((mv, i) => {
      key += ' ' + mv.san;
      if (mv.note) { if (!inherited.has(key)) inherited.set(key, mv.note); }
      else if (inherited.has(key)) mv.note = inherited.get(key);
      const mine = (i % 2 === 0) === (course.side === 'white');
      if (mine && !mv.note) errors.push(`${where}: no explanation for ${Math.floor(i / 2) + 1}${i % 2 ? '...' : '.'}${mv.san}`);
    });
    const last = line.moves.length - 1;
    if ((last % 2 === 0) !== (course.side === 'white') )
      errors.push(`${where}: line must end with the trained side's move`);
    for (const f of ['name', 'plan'])
      for (const l of ['en', 'zh']) if (!line[f]?.[l]) errors.push(`${where}: missing ${f}.${l}`);
    return line;
  });
  for (const f of ['name', 'intro'])
    for (const l of ['en', 'zh']) if (!course[f]?.[l]) errors.push(`${file}: missing ${f}.${l}`);
  return course;
}

const files = fs.readdirSync(path.join(root, 'content')).filter((f) => f.endsWith('.txt')).sort();
const courses = files.map(parseCourse);
const ids = courses.flatMap((c) => c.lines.map((l) => `${c.id}/${l.id}`));
for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) errors.push(`duplicate line id ${id}`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
courses.sort((a, b) => Number(a.order) - Number(b.order));
fs.writeFileSync(path.join(out, 'courses.json'), JSON.stringify(courses));

// Opening names: position -> [eco, name, moves]
const eco = {};
let rows = 0;
for (const f of ['a', 'b', 'c', 'd', 'e']) {
  const text = fs.readFileSync(path.join(root, 'data/eco', `${f}.tsv`), 'utf8');
  for (const row of text.trim().split('\n').slice(1)) {
    const [code, name, pgn] = row.split('\t');
    const chess = new Chess();
    const sans = pgn.split(/\s+/).filter((t) => !/^\d+\.+$/.test(t));
    for (const s of sans) chess.move(s);
    const key = posKey(chess.fen());
    if (!eco[key] || eco[key][2].split(' ').length > sans.length) eco[key] = [code, name, sans.join(' ')];
    rows++;
  }
}
fs.writeFileSync(path.join(out, 'eco.json'), JSON.stringify(eco));
console.log(`${courses.length} courses, ${ids.length} lines, ${rows} named openings`);
