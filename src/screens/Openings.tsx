import { useState } from 'preact/hooks';
import type { Course, Line, Side } from '../types';
import { Board } from '../components/Board';
import { Icon, Pips, Top } from '../components/ui';
import { fensOf, moveNo } from '../lib/chess';
import { COURSES, customCourses, getGames, nextNew, update, type State } from '../lib/store';
import { today } from '../lib/srs';
import { learnedIn } from '../lib/mixed';
import { train } from '../session';
import { t, tn, type Key } from '../i18n';

export const lineStates = (s: State, c: Course) => c.lines.map((l) => {
  const p = s.progress[`${c.id}/${l.id}`];
  return !p ? 'new' as const : p.due <= today() ? 'due' as const : 'ok' as const;
});

export function Openings({ s }: { s: State }) {
  const stats = getGames().report?.courses ?? {};
  const mine = customCourses(s);
  const row = (c: Course) => {
    const st = lineStates(s, c), g = stats[c.id];
    return (
      <li key={c.id}><a class="row" href={`#course-${c.id}`}>
        <span>
          <b>{c.name[s.lang]}</b>
          <small>{c.level ? t(`level${c.level}` as Key) + '・' : ''}{t('linesOf', { a: st.filter((x) => x !== 'new').length, b: st.length })}
            {g && <><br />{t('playedN', { n: g.games, p: Math.round((g.score / g.games) * 100) })}</>}</small>
        </span>
        <Pips states={st} /><Icon name="next" />
      </a></li>
    );
  };
  // Openings the user already plays come first.
  const of = (side: Side) => COURSES.filter((c) => c.side === side)
    .sort((a, b) => (stats[b.id]?.games ?? 0) - (stats[a.id]?.games ?? 0));
  return (
    <main class="page">
      <Top title={t('openings')} />
      <div class="cols">
        <section><h2><i class="dot white" />{t('asWhite')}</h2><ul class="list">{of('white').map(row)}</ul></section>
        <section><h2><i class="dot black" />{t('asBlack')}</h2><ul class="list">{of('black').map(row)}</ul></section>
      </div>
      <h2>{t('myLines')}</h2>
      <ul class="list">
        {mine.map(row)}
        <li><a class="row" href="#library"><span><b>{t('addLine')}</b><small>{t('addLineText')}</small></span><Icon name="next" /></a></li>
      </ul>
    </main>
  );
}

export function CoursePage({ s, course }: { s: State; course: Course }) {
  const next = nextNew(s, course.id);
  const known = learnedIn(course, s.progress).length;
  const [open, setOpen] = useState<string | null>(next?.line.id ?? null);
  const shown = course.lines.find((l) => l.id === open) ?? course.lines[0];
  const fens = fensOf(shown.moves);
  return (
    <main class="page course">
      <Top title={course.name[s.lang]} back="#openings" />
      <div class="split">
        <div class="stick">
          <Board fen={fens[fens.length - 1]} side={course.side} last={shown.moves[shown.moves.length - 1].uci} />
        </div>
        <div>
          <p class="lead">{course.intro[s.lang]}</p>
          <div class="acts">
            {next && <button class="primary" onClick={() => train({ mode: 'learn', queue: [next], back: '' })}>{t('learnNextLine')}</button>}
            {known > 1 && <button class={next ? '' : 'primary'} onClick={() => train({ mode: 'mixed', course, back: '' })}>{t('mixedN', { n: known })}</button>}
          </div>
          <p class="fine">{known > 1 ? t('mixedText', { n: known }) : course.lines.length > 1 && t('mixedLocked')}</p>
          <button class="text" onClick={() => train({ mode: 'drill', course, back: '' })}>{t('drill')}</button>
          <ul class="list lines">
            {course.lines.map((l) => <LineRow key={l.id} s={s} course={course} line={l} open={open === l.id} toggle={() => setOpen(open === l.id ? null : l.id)} />)}
          </ul>
        </div>
      </div>
    </main>
  );
}

function LineRow({ s, course, line, open, toggle }: { s: State; course: Course; line: Line; open: boolean; toggle: () => void }) {
  const p = s.progress[`${course.id}/${line.id}`];
  const days = p ? p.due - today() : 0;
  const status = !p ? t('isNew') : days <= 0 ? t('dueNow') : tn('dueIn1', 'dueIn', days);
  const state = !p ? 'new' : days <= 0 ? 'due' : 'ok';
  return (
    <li class={open ? 'open' : ''}>
      <button class="row" aria-expanded={open} onClick={toggle}>
        <Pips states={[state]} /><span><b>{line.name[s.lang]}</b><small>{status}</small></span><Icon name="down" />
      </button>
      {open && (
        <div class="detail">
          <div class="acts">
            <button class={p ? '' : 'primary'} onClick={() => train({ mode: 'learn', queue: [{ course, line }], back: '' })}>{t('learn')}</button>
            <button class={p ? 'primary' : ''} onClick={() => train({ mode: 'review', queue: [{ course, line }], back: '' })}>{t('quiz')}</button>
          </div>
          {line.plan && <><h3>{t('plan')}</h3><p>{line.plan[s.lang]}</p></>}
          <h3>{t('moves')}</h3>
          <ol class="notes">
            {line.moves.map((m, i) => <li key={i} class={m.note ? '' : 'bare'}><b>{moveNo(i)} {m.san}</b>{m.note && <span>{m.note[s.lang]}</span>}</li>)}
          </ol>
          {course.id.startsWith('my-') && (
            <button class="danger" onClick={() => update({
              custom: s.custom.filter((c) => c.id !== line.id),
              progress: Object.fromEntries(Object.entries(s.progress).filter(([k]) => k !== `${course.id}/${line.id}`)),
            })}>{t('remove')}</button>
          )}
        </div>
      )}
    </li>
  );
}
