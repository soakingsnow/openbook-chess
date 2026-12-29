import { Board } from '../components/Board';
import { Icon, Pips } from '../components/ui';
import { fensOf } from '../lib/chess';
import { COURSES, dueItems, findCourse, nextNew, stageDue, streak, type State } from '../lib/store';
import { today } from '../lib/srs';
import { learnedIn } from '../lib/mixed';
import { train } from '../session';
import { t, tn } from '../i18n';
import { lineStates } from './Openings';

export function Home({ s }: { s: State }) {
  const due = dueItems(s);
  const fresh = nextNew(s);
  const started = s.active.length > 0;
  const show = due[0] ?? fresh ?? { course: COURSES[0], line: COURSES[0].lines[0] };
  const fens = fensOf(show.line.moves);
  // A position a few moves in looks like the opening; the end would give the answer away.
  const ply = Math.min(show.line.moves.length, show.course.side === 'white' ? 7 : 6);
  const learned = Object.values(s.progress).filter((p) => p.level > 0).length;

  return (
    <main class="page home">
      <section class="hero">
        <div class="hero-text">
          {due.length ? <>
            <h1>{tn('due1', 'dueN', due.length)}</h1>
            <p>{t('nextUp')}：{show.course.name[s.lang]}・{show.line.name[s.lang]}</p>
            <button class="primary" onClick={() => train({ mode: 'review', queue: due, back: '' })}>{t('startReview')}</button>
          </> : started ? <>
            <h1>{s.days[today()] ? t('allDone') : t('learnNext')}</h1>
            {fresh ? <>
              <p>{t('nextUp')}：{fresh.course.name[s.lang]}・{fresh.line.name[s.lang]}</p>
              <button class="primary" onClick={() => train({ mode: 'learn', queue: [fresh], back: '' })}>{t('learnThis')}</button>
            </> : <>
              <p>{t('finishedAll')}</p><a class="btn primary" href="#openings">{t('pick')}</a>
            </>}
          </> : <>
            <h1>{t('welcome')}</h1>
            <p>{t('welcomeText')}</p>
            <a class="btn primary" href="#games">{t('connect')}</a>
            <a class="btn ghost" href="#openings">{t('pick')}</a>
          </>}
        </div>
        <Board fen={fens[ply]} side={show.course.side} last={show.line.moves[ply - 1].uci} />
      </section>

      {started && <>
        <dl class="facts">
          <div><dt>{t('streak')}</dt><dd>{streak(s)}</dd></div>
          <div><dt>{t('learned')}</dt><dd>{learned}</dd></div>
          <div><dt>{t('today')}</dt><dd>{s.days[today()] ?? 0}</dd></div>
        </dl>
        {stageDue(s).slice(0, 2).map((c) => (
          <button key={c.id} class="row link" onClick={() => train({ mode: 'mixed', course: c, back: '' })}>
            <span><b>{t('mixed')}</b><small>{t('mixedPrompt', { c: c.name[s.lang], n: learnedIn(c, s.progress).length })}</small></span><Icon name="next" />
          </button>
        ))}
        {due.length > 0 && fresh && (
          <button class="row link" onClick={() => train({ mode: 'learn', queue: [fresh], back: '' })}>
            <span><b>{t('learnNext')}</b><small>{fresh.course.name[s.lang]}・{fresh.line.name[s.lang]}</small></span><Icon name="next" />
          </button>
        )}
        <h2>{t('myOpenings')}</h2>
        <ul class="list">
          {s.active.map((id) => findCourse(s, id)).filter((c) => !!c).map((c) => (
            <li key={c.id}><a class="row" href={`#course-${c.id}`}>
              <i class={`dot ${c.side}`} /><span><b>{c.name[s.lang]}</b><Pips states={lineStates(s, c)} /></span><Icon name="next" />
            </a></li>
          ))}
        </ul>
      </>}
    </main>
  );
}
