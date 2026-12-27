/** Spaced repetition per line: a clean run moves up a level, a mistake moves down two. */
export interface Progress { level: number; due: number; runs: number; clean: number }

export const INTERVALS = [1, 3, 7, 16, 35, 80, 180];

/** Whole local days since 1970, so "tomorrow" means the user's tomorrow. */
export function today(d = new Date()): number {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}

export function grade(p: Progress | undefined, mistakes: number, day: number): Progress {
  const old = p ?? { level: 0, due: day, runs: 0, clean: 0 };
  const clean = mistakes === 0;
  // Extra practice before the due date must not inflate the interval.
  const early = !!p && p.due > day;
  let level = old.level;
  if (!clean) level = Math.max(0, level - 2);
  else if (!early) level = Math.min(INTERVALS.length, level + 1);
  const due = clean && early ? old.due : day + (clean ? INTERVALS[level - 1] : 1);
  return { level, due, runs: old.runs + 1, clean: old.clean + (clean ? 1 : 0) };
}
