import type { Course } from './types';
import type { Item } from './lib/store';

/** What the trainer should run next. Kept in memory: a reload simply returns home. */
export type Session =
  | { mode: 'learn' | 'review'; queue: Item[]; back: string }
  | { mode: 'drill'; course: Course; back: string };

let session: Session | null = null;
export const getSession = () => session;
export function train(s: Session) {
  session = { ...s, back: location.hash || '#home' };
  location.hash = '#train';
}
