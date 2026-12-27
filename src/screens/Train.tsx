import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Chess } from 'chess.js';
import type { Course, Line, Move } from '../types';
import { Board } from '../components/Board';
import { Icon } from '../components/ui';
import { fensOf, fitting, isMine, legalMoves, moveNo, posKey } from '../lib/chess';
import { getState, lineKey, loadEco, nextNew, record, type Item } from '../lib/store';
import { today } from '../lib/srs';
import { openingName, t, tn } from '../i18n';
import type { Session } from '../session';

const REPLY_MS = 550;

export function Train({ session }: { session: Session }) {
  const [at, setAt] = useState(0);
  const [run, setRun] = useState(0);
  const [quiz, setQuiz] = useState(session.mode !== 'learn');
  // Lines are appended when the user asks for the next new one.
  const [queue, setQueue] = useState<Item[]>(session.mode === 'drill' ? [] : session.queue);
  const leave = () => { location.hash = session.back === '#train' ? '#home' : session.back; };

  if (session.mode === 'drill') {
    return <Run key={run} course={session.course} line={null} mode="drill" onLeave={leave}
      onAgain={() => setRun(run + 1)} />;
  }
  const item = queue[at];
  const go = () => {
    if (at + 1 < queue.length) { setAt(at + 1); setQuiz(session.mode !== 'learn'); return; }
    const more = nextNew(getState(), item.course.id);
    if (session.mode === 'learn' && more) { setQueue([...queue, more]); setAt(at + 1); setQuiz(false); }
  };
  const hasNext = at + 1 < queue.length || (session.mode === 'learn'
    && item.course.lines.some((l) => l.id !== item.line.id && !getState().progress[`${item.course.id}/${l.id}`]));
  return (
    <Run key={`${lineKey(item)}-${at}-${run}-${quiz}`} course={item.course} line={item.line} mode={quiz ? 'quiz' : 'learn'}
      left={queue.length - at} onLeave={leave} onAgain={() => setRun(run + 1)}
      onQuiz={() => setQuiz(true)} onNext={hasNext ? go : undefined} />
  );
}

interface RunProps {
  course: Course; line: Line | null; mode: 'learn' | 'quiz' | 'drill'; left?: number;
  onLeave: () => void; onAgain: () => void; onQuiz?: () => void; onNext?: () => void;
}

function Run({ course, line, mode, left = 1, onLeave, onAgain, onQuiz, onNext }: RunProps) {
  const lang = getState().lang;
  const [played, setPlayed] = useState<Move[]>([]);
  const [view, setView] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [msg, setMsg] = useState('');
  const [flash, setFlash] = useState<{ square: string; kind: 'ok' | 'bad'; key: number } | null>(null);
  const [name, setName] = useState('');
  const strip = useRef<HTMLDivElement>(null);
  const saved = useRef(false);

  const ply = played.length;
  const sans = played.map((m) => m.san);
  const options = line ? (ply < line.moves.length ? [line] : []) : fitting(course, sans);
  const done = options.length === 0;
  const mine = !done && isMine(ply, course.side);
  const expected = mine ? options[0].moves[ply] : null;

  const fen = useMemo(() => fensOf(played)[ply], [played]);
  const dests = useMemo(() => (mine && view === null ? legalMoves(fen) : undefined), [fen, mine, view]);

  // The opponent answers by itself.
  useEffect(() => {
    if (done || mine) return;
    const id = setTimeout(() => {
      const pick = options[Math.floor(Math.random() * options.length)].moves[ply];
      setPlayed([...played, pick]);
    }, ply === 0 ? 350 : REPLY_MS);
    return () => clearTimeout(id);
  }, [ply, done, mine]);

  // Quiz results are saved once, when the line ends.
  useEffect(() => {
    if (done && mode === 'quiz' && line && !saved.current) { saved.current = true; record({ course, line }, mistakes); }
  }, [done]);

  useEffect(() => { strip.current?.scrollTo({ left: 1e6, behavior: 'smooth' }); }, [ply, done]);

  // For lines without written notes, at least name the position.
  useEffect(() => {
    if (!course.id.startsWith('my-')) return;
    let live = true;
    loadEco().then((eco) => {
      const fens = fensOf(played);
      const hit = [...fens].reverse().map((f) => eco[posKey(f)]).find(Boolean);
      if (live) setName(hit ? openingName(hit[1]) : '');
    }).catch(() => {});
    return () => { live = false; };
  }, [ply]);

  const onMove = (from: string, to: string) => {
    const c = new Chess(fen);
    const mv = c.move({ from, to, promotion: 'q' });
    const hit = options.map((o) => o.moves[ply]).find((m) => m.san === mv.san);
    if (hit) {
      setPlayed([...played, hit]); setTries(0); setMsg('');
      setFlash({ square: to, kind: 'ok', key: Date.now() });
      return;
    }
    setFlash({ square: to, kind: 'bad', key: Date.now() });
    // A good move from a sibling variation is not a mistake, just not this line.
    const other = fitting(course, sans).find((l) => l.moves[ply].san === mv.san);
    if (other) { setMsg(t('otherLine', { m: mv.san, l: other.name[lang] })); return; }
    if (tries === 0 && mode !== 'learn') setMistakes(mistakes + 1);
    setTries(tries + 1);
    setMsg(t('notThat', { m: mv.san }));
  };
  const hint = () => {
    if (tries === 0) setMistakes(mistakes + 1);
    setTries(Math.max(2, tries + 1));
    setMsg(tries >= 2 ? '' : t('hintPiece'));
  };

  const showArrow = !!expected && (mode === 'learn' || tries >= 3);
  const shown = view === null ? ply : view;
  const shownFen = fensOf(played)[shown];
  const note = (m?: Move | null) => m?.note?.[lang];
  const lastOwn = played.findLastIndex((_, i) => isMine(i, course.side));
  const title = line ? line.name[lang] : done ? (course.lines.find((l) => l.moves.every((m, i) => m.san === sans[i]))?.name[lang] ?? '') : t('randomLine');
  const finished = line ?? course.lines.find((l) => l.moves.length === ply && l.moves.every((m, i) => m.san === sans[i]));

  return (
    <main class="train">
      <header class="trainbar">
        <button class="iconbtn" onClick={onLeave} aria-label={t('close')}><Icon name="close" /></button>
        <div><b>{title}</b><span>{course.name[lang]}・{t(mode === 'learn' ? 'learnMode' : mode === 'quiz' ? 'quizMode' : 'drillMode')}</span></div>
        {left > 1 && <span class="left">{t('left', { n: left })}</span>}
      </header>
      {line && <div class="bar" aria-hidden="true"><i style={{ width: `${(ply / line.moves.length) * 100}%` }} /></div>}

      <div class="stage">
        <Board fen={shownFen} side={course.side} dests={dests} onMove={onMove}
          last={shown > 0 ? played[shown - 1].uci : undefined}
          arrow={view === null && showArrow ? { from: expected!.uci.slice(0, 2), to: expected!.uci.slice(2, 4) } : null}
          mark={view === null && mine && tries >= 2 && !showArrow ? expected!.uci.slice(0, 2) : null}
          flash={view === null ? flash : null} />

        <div class="side">
          <div class="strip" ref={strip}>
            {played.map((m, i) => (
              <button key={i} class={i === shown - 1 ? 'on' : ''} onClick={() => setView(i === ply - 1 ? null : i + 1)}>
                {(i % 2 === 0 || i === 0) && <small>{moveNo(i)}</small>}{m.san}
              </button>
            ))}
          </div>

          <div class="talk" aria-live="polite">
            {view !== null ? (
              <>
                <p class="who">{t('browsing')}</p>
                <Said head={`${moveNo(view - 1)} ${played[view - 1].san}`} text={note(played[view - 1])} />
              </>
            ) : done ? (
              <Result mode={mode} mistakes={mistakes} finished={finished} course={course} last={played[ply - 1]} />
            ) : (
              <>
                {mode !== 'learn' && lastOwn >= 0 && <Said ok head={t('youPlayed', { m: played[lastOwn].san })} text={note(played[lastOwn])} />}
                {mine && ply > 0 && <Said head={t('opponent', { m: played[ply - 1].san })} text={note(played[ply - 1])} />}
                {mine && mode === 'learn' && <Said you head={t('playArrow', { m: expected!.san })} text={note(expected)} />}
                {mine && mode !== 'learn' && !msg && <p class="turn">{t('yourMove')}</p>}
                {msg && <p class={`msg${tries ? ' bad' : ''}`}>{msg}</p>}
                {name && <p class="who">{t('nowIn', { l: name })}</p>}
              </>
            )}
          </div>

          <div class="acts">
            {view !== null ? <button class="primary" onClick={() => setView(null)}>{t('resume')}</button>
              : done ? (
                mode === 'learn' ? <button class="primary" onClick={onQuiz}>{t('startQuiz')}</button>
                  : <>
                    <button onClick={onAgain}>{t('again')}</button>
                    {onNext ? <button class="primary" onClick={onNext}>{t('next')}</button>
                      : <button class="primary" onClick={onLeave}>{t('finish')}</button>}
                  </>
              ) : mode !== 'learn' && <button onClick={hint} disabled={!mine || tries >= 3}><Icon name="hint" />{t('hint')}</button>}
          </div>
        </div>
      </div>
    </main>
  );
}

function Said({ head, text, you, ok }: { head: string; text?: string; you?: boolean; ok?: boolean }) {
  return <div class={`said${you ? ' you' : ''}${ok ? ' ok' : ''}`}><b>{head}</b>{text && <p>{text}</p>}</div>;
}

function Result({ mode, mistakes, finished, course, last }: {
  mode: string; mistakes: number; finished?: Line; course: Course; last?: Move;
}) {
  const lang = getState().lang;
  const p = finished && getState().progress[`${course.id}/${finished.id}`];
  const days = p ? p.due - today() : 0;
  return (
    <>
      {mode === 'learn' ? <><Said you head={last?.san ?? ''} text={last?.note?.[lang]} /><p class="turn">{t('learnedNow')}</p></> : (
        <p class={`score ${mistakes ? '' : 'good'}`}>
          <b>{mistakes ? tn('mistakes1', 'mistakesN', mistakes) : t('perfect')}</b>
          {mode === 'quiz' && days > 0 && <span>{tn('reviewIn1', 'reviewIn', days)}</span>}
          {mode === 'drill' && finished && <span>{t('itWas', { l: finished.name[lang] })}</span>}
        </p>
      )}
      {finished?.plan && <div class="said"><b>{t('plan')}</b><p>{finished.plan[lang]}</p></div>}
    </>
  );
}
