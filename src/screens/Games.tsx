import { useState } from 'preact/hooks';
import type { Game, Side } from '../types';
import { Board } from '../components/Board';
import { Icon, Seg, Top } from '../components/ui';
import { analyse, type OpeningStat } from '../lib/analyse';
import { fromPgn, ImportError, importChessCom, importLichess } from '../lib/import';
import { COURSES, findCourse, loadEco, saveGames, update, type State } from '../lib/store';
import type { useStore } from '../lib/store';
import { train } from '../session';
import { openingName, t, type Key } from '../i18n';

/** "2026/12", "2026/11", ... newest first */
const lastMonths = (n: number) => Array.from({ length: n }, (_, i) => {
  const now = new Date(), d = new Date(now.getFullYear(), now.getMonth() - i, 1);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`;
});

const pct = (x: { score: number; games: number }) => Math.round((x.score / x.games) * 100);

export function Games({ s, saved }: { s: State; saved: ReturnType<typeof useStore>['saved'] }) {
  const { report } = saved;
  const [names, setNames] = useState(s.accounts);
  const [max, setMax] = useState<'100' | '300' | '1000'>('300');
  const [busy, setBusy] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [form, setForm] = useState(!report);
  const [blocked, setBlocked] = useState(false);

  const digest = async (games: Game[]) => {
    const unique = [...new Map(games.map((g) => [g.id, g])).values()].sort((a, b) => b.time - a.time);
    const eco = await loadEco();
    const rep = await analyse(unique, COURSES, eco, (n) => setBusy(t('analysing', { n, t: unique.length })));
    saveGames(unique, rep);
    setForm(false);
  };

  const run = async () => {
    const accounts = { chesscom: names.chesscom.trim().replace(/^@/, ''), lichess: names.lichess.trim().replace(/^@/, '') };
    if (!accounts.chesscom && !accounts.lichess) { setErrors([t('needName')]); return; }
    update({ accounts });
    setErrors([]); setBlocked(false); setBusy(t('loading', { n: 0 }));
    const count = [0, 0];
    const show = (i: number) => (n: number) => { count[i] = n; setBusy(t('loading', { n: count[0] + count[1] })); };
    const jobs: [string, Promise<Game[]>][] = [];
    if (accounts.chesscom) jobs.push(['Chess.com', importChessCom(accounts.chesscom, Number(max), show(0))]);
    if (accounts.lichess) jobs.push(['Lichess', importLichess(accounts.lichess, Number(max), show(1))]);
    const results = await Promise.allSettled(jobs.map((j) => j[1]));
    const games: Game[] = [], bad: string[] = [];
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') games.push(...r.value);
      else bad.push(t(`err_${r.reason instanceof ImportError ? r.reason.code : 'network'}` as Key, { w: jobs[i][0] }));
    });
    setErrors(bad);
    // A bot check at Chess.com looks like a network failure from here, so offer another way in.
    setBlocked(results.some((r, i) => jobs[i][0] === 'Chess.com' && r.status === 'rejected' && r.reason?.code !== 'notfound' && r.reason?.code !== 'empty'));
    try { if (games.length) await digest(games); } catch { setErrors([...bad, t('err_network', { w: 'Openbook' })]); }
    setBusy('');
  };

  const file = async (f?: File) => {
    if (!f) return;
    setErrors([]); setBlocked(false);
    const games = fromPgn(await f.text(), Object.values(s.accounts).filter(Boolean));
    if (!games.length) { setErrors([t('err_pgn')]); return; }
    setBusy(t('analysing', { n: 0, t: games.length }));
    try { await digest(games); } catch { setErrors([t('err_pgn')]); }
    setBusy('');
  };

  return (
    <main class="page">
      <Top title={t('gamesTitle')} />
      {form ? (
        <form class="form narrow" onSubmit={(e) => { e.preventDefault(); if (!busy) run(); }}>
          <p class="lead">{t('gamesText')}</p>
          {(['chesscom', 'lichess'] as const).map((k) => (
            <label key={k}>{k === 'chesscom' ? 'Chess.com' : 'Lichess'}
              <input id={`user-${k}`} value={names[k]} placeholder={t('username')} autocapitalize="none" autocorrect="off" spellcheck={false}
                autocomplete="off" onInput={(e) => setNames({ ...names, [k]: e.currentTarget.value })} />
            </label>
          ))}
          <div class="field">{t('howMany')}
            <Seg label={t('howMany')} value={max} options={[['100', '100'], ['300', '300'], ['1000', '1000']]} onChange={setMax} />
          </div>
          <button class="primary" disabled={!!busy}>{busy || t('analyse')}</button>
          <label class="filebtn">{t('orPgn')}<input type="file" accept=".pgn,.txt" disabled={!!busy} onChange={(e) => file(e.currentTarget.files?.[0])} /></label>
        </form>
      ) : <p class="lead">{t('basedOn', { n: report!.games })}　<button class="text" onClick={() => setForm(true)}>{t('redo')}</button></p>}
      {errors.map((e) => <p key={e} class="msg bad" role="alert">{e}</p>)}
      {blocked && <div class="fallback"><p>{t('ccFallback')}</p>
        {lastMonths(3).map((m) => (
          <a key={m} class="btn" target="_blank" rel="noreferrer" href={`https://api.chess.com/pub/player/${encodeURIComponent(s.accounts.chesscom.toLowerCase())}/games/${m}/pgn`}>{m}</a>
        ))}
      </div>}

      {report && <>
        {report.slips.length > 0 && <>
          <h2>{t('slips')}</h2><p class="fine">{t('slipsText')}</p>
          <ul class="slips">
            {report.slips.slice(0, 6).map((x) => {
              const course = findCourse(s, x.courseId), line = course?.lines.find((l) => l.id === x.lineId);
              if (!course || !line) return null;
              const uci = line.moves[x.ply].uci;
              return (
                <li key={x.fen + x.played}>
                  <Board fen={x.fen} side={course.side} arrow={{ from: uci.slice(0, 2), to: uci.slice(2, 4) }} />
                  <div>
                    <b>{course.name[s.lang]}</b>
                    <p>{t('slip', { no: Math.floor(x.ply / 2) + 1, p: x.played, n: x.games, e: x.expected })}</p>
                    {line.moves[x.ply].note && <p class="fine">{line.moves[x.ply].note![s.lang]}</p>}
                    <button onClick={() => train({ mode: 'learn', queue: [{ course, line }], back: '' })}>{t('practise')}</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>}
        <h2>{t('topOpenings')}</h2>
        <div class="cols">
          {(['white', 'black'] as Side[]).map((side) => <Freq key={side} s={s} side={side} all={report.openings.filter((o) => o.side === side)} />)}
        </div>
      </>}
    </main>
  );
}

function Freq({ s, side, all }: { s: State; side: Side; all: OpeningStat[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const max = all[0]?.games ?? 1;
  return (
    <section>
      <h3><i class={`dot ${side}`} />{t(side === 'white' ? 'asWhite' : 'asBlack')}</h3>
      <ul class="list freq">
        {(full ? all : all.slice(0, 6)).map((o) => {
          const course = COURSES.find((c) => c.side === side && FAMILY[c.id]?.includes(o.family));
          return (
            <li key={o.family}>
              <button class="row" aria-expanded={open === o.family} onClick={() => setOpen(open === o.family ? null : o.family)}>
                <span><b>{openingName(o.family, s.lang)}</b>
                  <i class="meter"><i style={{ width: `${(o.games / max) * 100}%` }} /></i>
                  <small>{t('gamesN', { n: o.games })}・{t('scoreP', { p: pct(o) })}</small></span><Icon name="down" />
              </button>
              {open === o.family && <div class="detail">
                <ul class="vars">{o.variations.slice(0, 6).map((v) => (
                  <li key={v.name}><span>{openingName(v.name, s.lang)}</span><small>{t('gamesN', { n: v.games })}・{pct(v)}%</small></li>
                ))}</ul>
                {course && <a class="btn" href={`#course-${course.id}`}>{t('study')}</a>}
              </div>}
            </li>
          );
        })}
      </ul>
      {!full && all.length > 6 && <button class="text" onClick={() => setFull(true)}>{t('showAll')}</button>}
    </section>
  );
}

/** Which course teaches a family from the dataset, for the "study this" link. */
const FAMILY: Record<string, string[]> = {
  italian: ['Italian Game', "Bishop's Opening"], london: ['London System', "Queen's Pawn Game", 'Indian Defense'],
  'queens-gambit': ["Queen's Gambit", "Queen's Gambit Declined", "Queen's Gambit Accepted", 'Slav Defense', 'Semi-Slav Defense'],
  'ruy-lopez': ['Ruy Lopez'], scotch: ['Scotch Game'], vienna: ['Vienna Game', 'Vienna Gambit, with Max Lange Defense'], alapin: ['Sicilian Defense'],
  'french-advance': ['French Defense'], 'caro-advance': ['Caro-Kann Defense'], 'anti-scandinavian': ['Scandinavian Defense'], english: ['English Opening'],
  'caro-kann': ['Caro-Kann Defense'], sicilian: ['Sicilian Defense'], french: ['French Defense'], scandinavian: ['Scandinavian Defense'],
  'open-games': ['Italian Game', 'Ruy Lopez', 'Scotch Game', 'Vienna Game', "King's Gambit Accepted", "King's Gambit Declined", "King's Gambit", "King's Pawn Game", "Bishop's Opening"],
  'kings-indian': ["King's Indian Defense"], qgd: ["Queen's Gambit Declined", "Queen's Gambit", 'London System', "Queen's Pawn Game", 'Catalan Opening'],
  slav: ['Slav Defense', 'Semi-Slav Defense'], 'nimzo-indian': ['Nimzo-Indian Defense', "Queen's Indian Defense"],
};
