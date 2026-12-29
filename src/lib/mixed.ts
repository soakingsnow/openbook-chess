import type { Course, Line } from '../types';

/**
 * Mixed review: the user plays from move one without being told the variation. The
 * opponent steers towards lines that have not come up yet, until every one was tested.
 */
export interface Miss { ply: number; played: string | null; expected: string }
export interface Tested { line: Line; misses: Miss[] }

const starts = (l: Line, played: string[]) => played.every((s, i) => l.moves[i]?.san === s);

/** Lines still to be tested that fit the moves so far and have a next move. */
export const openLines = (pool: Line[], played: string[]) => pool.filter((l) => l.moves.length > played.length && starts(l, played));

/** Lines completed by these moves. A line that is the beginning of a longer one counts too. */
export const completed = (pool: Line[], played: string[]) => pool.filter((l) => l.moves.length <= played.length && l.moves.every((m, i) => m.san === played[i]));

/**
 * ok: right for a line still to be tested. known: right for a line the user learned, but not
 * one that is left in this round, so it is no mistake. wrong: everything else.
 */
export function judge(pool: Line[], learned: Line[], played: string[], san: string): 'ok' | 'known' | 'wrong' {
  const next = (lines: Line[]) => openLines(lines, played).some((l) => l.moves[played.length].san === san);
  return next(pool) ? 'ok' : next(learned) ? 'known' : 'wrong';
}

/** All moves that would be right here, for the result page. */
export const expectedSans = (pool: Line[], played: string[]) =>
  [...new Set(openLines(pool, played).map((l) => l.moves[played.length].san))].join(' / ');

export interface MixedRecord { day: number; lines: number }

/** Time for a stage review: new lines since the last one, or a week has passed. */
export const isStageDue = (learned: number, last: MixedRecord | undefined, day: number) =>
  learned >= 2 && (!last || learned > last.lines || day - last.day >= 7);

export const learnedIn = (course: Course, progress: Record<string, unknown>) =>
  course.lines.filter((l) => progress[`${course.id}/${l.id}`]);
