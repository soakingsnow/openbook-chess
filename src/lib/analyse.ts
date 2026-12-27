import { Chess } from 'chess.js';
import type { Course, Game, Side } from '../types';
import { fensOf, isMine, posKey, START } from './chess';

export type Eco = Record<string, [string, string, string]>;

export interface OpeningStat {
  side: Side; family: string; games: number; score: number;
  variations: { name: string; games: number; score: number }[];
}
/** A position from a course where the user keeps choosing something else. */
export interface Slip {
  courseId: string; lineId: string; ply: number; fen: string;
  played: string; expected: string; games: number; score: number;
}
export interface Report {
  games: number;
  openings: OpeningStat[];
  courses: Record<string, { games: number; score: number }>;
  slips: Slip[];
}

const PLIES = 24;

/** Walks games move by move; shared openings are only computed once. */
function walker() {
  const cache = new Map<string, string | null>([['', START]]);
  return (moves: string[]) => {
    const fens = [START];
    let key = '';
    for (const san of moves.slice(0, PLIES)) {
      const prev = fens[fens.length - 1];
      key += ' ' + san;
      let fen = cache.get(key);
      if (fen === undefined) {
        try { const c = new Chess(prev); c.move(san); fen = c.fen(); } catch { fen = null; }
        cache.set(key, fen);
      }
      if (!fen) break;
      fens.push(fen);
    }
    return fens;
  };
}

export function nameOf(fens: string[], eco: Eco): string | null {
  for (let i = fens.length - 1; i > 0; i--) {
    const hit = eco[posKey(fens[i])];
    if (hit) return hit[1];
  }
  return null;
}

export async function analyse(
  games: Game[], courses: Course[], eco: Eco, onProgress: (done: number) => void = () => {},
): Promise<Report> {
  const walk = walker();
  const book = courses.map((course) => {
    const own = new Map<string, { sans: Set<string>; san: string; lineId: string; ply: number; fen: string }>();
    for (const line of course.lines) {
      const fens = fensOf(line.moves);
      line.moves.forEach((m, ply) => {
        if (!isMine(ply, course.side)) return;
        const k = posKey(fens[ply]);
        const e = own.get(k);
        if (e) e.sans.add(m.san);
        else own.set(k, { sans: new Set([m.san]), san: m.san, lineId: line.id, ply, fen: fens[ply] });
      });
    }
    return { course, own, match: new Set(course.match) };
  });

  const stats = new Map<string, OpeningStat>();
  const perCourse: Report['courses'] = {};
  const slips = new Map<string, Slip>();

  for (let g = 0; g < games.length; g++) {
    const game = games[g];
    const fens = walk(game.moves);
    const keys = fens.map(posKey);

    const full = nameOf(fens, eco) ?? 'Other';
    const [family] = full.split(':');
    const id = game.side + family;
    const s = stats.get(id) ?? { side: game.side, family, games: 0, score: 0, variations: [] };
    s.games++; s.score += game.score;
    let v = s.variations.find((x) => x.name === full);
    if (!v) s.variations.push((v = { name: full, games: 0, score: 0 }));
    v.games++; v.score += game.score;
    stats.set(id, s);

    for (const { course, own, match } of book) {
      if (course.side !== game.side) continue;
      const start = keys.findIndex((k) => match.has(k));
      if (start < 0) continue;
      const c = (perCourse[course.id] ??= { games: 0, score: 0 });
      c.games++; c.score += game.score;
      for (let ply = start; ply < fens.length - 1; ply++) {
        if (!isMine(ply, course.side)) continue;
        const e = own.get(keys[ply]);
        if (!e) continue;
        const san = game.moves[ply];
        if (e.sans.has(san)) continue;
        // Another reply to the very first position of a course is a different opening, not a slip.
        if (ply === start) break;
        const sid = keys[ply] + san;
        const slip = slips.get(sid) ?? {
          courseId: course.id, lineId: e.lineId, ply: e.ply, fen: e.fen, played: san, expected: e.san, games: 0, score: 0,
        };
        slip.games++; slip.score += game.score;
        slips.set(sid, slip);
        break; // only the first departure of each game counts
      }
    }
    if (g % 40 === 39) { onProgress(g + 1); await new Promise((r) => setTimeout(r)); }
  }

  const openings = [...stats.values()].sort((a, b) => b.games - a.games);
  for (const o of openings) o.variations.sort((a, b) => b.games - a.games);
  return {
    games: games.length, openings, courses: perCourse,
    slips: [...slips.values()].filter((s) => s.games > 1).sort((a, b) => b.games - a.games).slice(0, 12),
  };
}
