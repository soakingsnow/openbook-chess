import { useEffect, useState } from 'preact/hooks';
import type { Course, Game, Lang, Line, Side } from '../types';
import courseData from '../data/generated/courses.json';
import ecoUrl from '../data/generated/eco.json?url';
import { grade, today, type Progress } from './srs';
import type { Report } from './analyse';
import { isStageDue, learnedIn, type MixedRecord } from './mixed';

export interface CustomLine { id: string; side: Side; name: string; moves: Line['moves'] }

export interface State {
  lang: Lang;
  theme: 'auto' | 'light' | 'dark';
  accounts: { chesscom: string; lichess: string };
  active: string[];
  progress: Record<string, Progress>;
  /** local day number -> lines trained */
  days: Record<number, number>;
  custom: CustomLine[];
  /** course id -> last complete mixed review */
  mixed: Record<string, MixedRecord>;
}

const KEY = 'openbook.v1';
const GAMES = 'openbook.games.v1';

const fresh = (): State => ({
  lang: (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh')) ? 'zh' : 'en',
  theme: 'auto', accounts: { chesscom: '', lichess: '' }, active: [], progress: {}, days: {}, custom: [], mixed: {},
});

function read<T>(key: string): T | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or full: keep working in memory */ }
}

let state: State = { ...fresh(), ...read<Partial<State>>(KEY) };
let saved = read<{ games: Game[]; report: Report | null }>(GAMES) ?? { games: [], report: null };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

export const getState = () => state;
export function update(patch: Partial<State>) { state = { ...state, ...patch }; write(KEY, state); emit(); }

export const getGames = () => saved;
export function saveGames(games: Game[], report: Report | null) { saved = { games, report }; write(GAMES, saved); emit(); }

export function useStore() {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((n) => n + 1); listeners.add(f); return () => { listeners.delete(f); }; }, []);
  return { state, saved };
}

export const COURSES = courseData as Course[];

/** The user's own lines, shown as one course per colour. */
export function customCourses(s: State): Course[] {
  return (['white', 'black'] as Side[]).flatMap((side) => {
    const lines = s.custom.filter((c) => c.side === side);
    if (!lines.length) return [];
    const zh = side === 'white' ? '我的棋譜（白）' : '我的棋譜（黑）';
    const en = side === 'white' ? 'My lines (White)' : 'My lines (Black)';
    return [{
      id: `my-${side}`, side, level: 0, eco: '', match: [],
      name: { zh, en }, intro: { zh: '你自己加入的變化。', en: 'Lines you added yourself.' },
      lines: lines.map((l) => ({ id: l.id, name: { zh: l.name, en: l.name }, moves: l.moves })),
    }];
  });
}
export const allCourses = (s: State) => [...COURSES, ...customCourses(s)];
export const findCourse = (s: State, id: string) => allCourses(s).find((c) => c.id === id);

export interface Item { course: Course; line: Line }
export const lineKey = (i: Item) => `${i.course.id}/${i.line.id}`;

export function dueItems(s: State): Item[] {
  const day = today();
  return allCourses(s)
    .flatMap((course) => course.lines.map((line) => ({ course, line })))
    .filter((i) => (s.progress[lineKey(i)]?.due ?? Infinity) <= day)
    .sort((a, b) => s.progress[lineKey(a)].due - s.progress[lineKey(b)].due);
}

export function nextNew(s: State, courseId?: string): Item | null {
  const ids = courseId ? [courseId] : s.active;
  for (const id of ids) {
    const course = findCourse(s, id);
    const line = course?.lines.find((l) => !s.progress[`${id}/${l.id}`]);
    if (course && line) return { course, line };
  }
  return null;
}

export function record(item: Item, mistakes: number) {
  const key = lineKey(item), day = today();
  update({
    progress: { ...state.progress, [key]: grade(state.progress[key], mistakes, day) },
    days: { ...state.days, [day]: (state.days[day] ?? 0) + 1 },
    active: state.active.includes(item.course.id) ? state.active : [...state.active, item.course.id],
  });
}

export function recordMixed(course: Course, lines: number) {
  update({ mixed: { ...state.mixed, [course.id]: { day: today(), lines } } });
}

/** Openings with enough learned lines that are ready for a stage review. */
export const stageDue = (s: State): Course[] => s.active.map((id) => findCourse(s, id))
  .filter((c): c is Course => !!c && isStageDue(learnedIn(c, s.progress).length, s.mixed[c.id], today()));

export function streak(s: State): number {
  let d = today(), n = 0;
  if (!s.days[d]) d--;
  while (s.days[d]) { n++; d--; }
  return n;
}

export const exportBackup = () => JSON.stringify({ app: 'openbook', version: 1, state });
export function importBackup(text: string) {
  const data = JSON.parse(text);
  if (data?.app !== 'openbook' || typeof data.state?.progress !== 'object') throw new Error('format');
  update({ ...fresh(), ...data.state });
}
export function resetAll() {
  saveGames([], null);
  update({ ...fresh(), lang: state.lang, theme: state.theme });
}

let ecoPromise: Promise<import('./analyse').Eco> | null = null;
export const loadEco = () => (ecoPromise ??= fetch(ecoUrl).then((r) => r.json()).catch((e) => { ecoPromise = null; throw e; }));
