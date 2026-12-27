import { Chess } from 'chess.js';
import type { Course, Line, Move, Side } from '../types';

export const START = new Chess().fen();

/** Position identity: board + side to move + castling (same rule as scripts/build-data.mjs). */
export const posKey = (fen: string) => fen.split(' ').slice(0, 3).join(' ');

/** Fens before each move plus the final one: fens[i] is the position where moves[i] is played. */
const fenCache = new WeakMap<Move[], string[]>();
export function fensOf(moves: Move[]): string[] {
  let fens = fenCache.get(moves);
  if (!fens) {
    const c = new Chess();
    fens = [c.fen()];
    for (const m of moves) { c.move(m.san); fens.push(c.fen()); }
    fenCache.set(moves, fens);
  }
  return fens;
}

export function legalMoves(fen: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const m of new Chess(fen).moves({ verbose: true })) {
    const list = out.get(m.from) ?? [];
    if (!list.includes(m.to)) list.push(m.to);
    out.set(m.from, list);
  }
  return out;
}

export const isMine = (ply: number, side: Side) => (ply % 2 === 0) === (side === 'white');
export const moveNo = (ply: number) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '…' : '.'}`;

/** Reads "1. e4 e5 2. Nf3" or a full PGN main line. Throws an Error naming the bad move. */
export function parseMoves(text: string, limit = 60): Move[] {
  const c = new Chess();
  const out: Move[] = [];
  for (const san of cleanSans(text).slice(0, limit)) {
    try {
      const m = c.move(san);
      out.push({ san: m.san, uci: m.from + m.to + (m.promotion ?? '') });
    } catch { throw new Error(san); }
  }
  return out;
}

export function cleanSans(pgn: string): string[] {
  let s = pgn.replace(/^\s*\[[^\]]*\]\s*$/gm, ' ').replace(/\{[^}]*\}/g, ' ').replace(/;.*$/gm, ' ');
  while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, ' ');
  return s.replace(/\$\d+/g, ' ').replace(/\d+\.+/g, ' ').split(/\s+/)
    .map((t) => t.replace(/[!?]+$/, ''))
    .filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
}

/** Lines of a course that still fit the moves played so far. */
export const fitting = (course: Course, played: string[]): Line[] =>
  course.lines.filter((l) => l.moves.length > played.length && played.every((s, i) => l.moves[i].san === s));
