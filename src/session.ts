import type { Course } from './types';
import { update, type Item } from './lib/store';

/** What the trainer should run next. Kept in memory: a reload simply returns home. */
export type Session =
  | { mode: 'learn' | 'review'; queue: Item[]; back: string }
  | { mode: 'drill' | 'mixed'; course: Course; back: string };

let session: Session | null = null;
export const getSession = () => session;
export function train(s: Session) {
  const inside = location.hash === '#train';
  session = { ...s, back: inside && session ? session.back : location.hash || '#home' };
  if (inside) update({}); // the address does not change, so redraw by hand
  else location.hash = '#train';
}
