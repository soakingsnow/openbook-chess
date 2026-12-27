import { useEffect, useState } from 'preact/hooks';
import type { Side } from '../types';
import type { Eco } from '../lib/analyse';
import { Seg, Top } from '../components/ui';
import { isMine, parseMoves } from '../lib/chess';
import { loadEco, update, type State } from '../lib/store';
import { openingName, t } from '../i18n';

export function Library({ s }: { s: State }) {
  const [eco, setEco] = useState<Eco | null>(null);
  const [q, setQ] = useState('');
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [side, setSide] = useState<Side>('white');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { loadEco().then(setEco).catch(() => {}); }, []);

  const words = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean);
  const hits = eco && words.length ? Object.values(eco).filter(([code, n]) => {
    const hay = `${code} ${n} ${openingName(n, 'zh')}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return words.every((w) => hay.includes(w));
  }).sort((a, b) => a[2].length - b[2].length).slice(0, 40) : [];

  const add = () => {
    try {
      const moves = parseMoves(text);
      // A line ends on the user's own move, so the last thing they do is answer.
      while (moves.length && !isMine(moves.length - 1, side)) moves.pop();
      if (!moves.length) { setMsg({ ok: false, text: t('tooShort') }); return; }
      update({ custom: [...s.custom, { id: `l${Date.now().toString(36)}`, side, name: name.trim() || moves.slice(0, 6).map((m) => m.san).join(' '), moves }] });
      setMsg({ ok: true, text: t('added') }); setText(''); setName('');
    } catch (e) { setMsg({ ok: false, text: t('badMove', { m: (e as Error).message }) }); }
  };

  return (
    <main class="page narrow">
      <Top title={t('addLine')} back="#openings" />
      <form class="form" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <Seg label={t('colour')} value={side} options={[['white', t('white')], ['black', t('black')]]} onChange={setSide} />
        <label>{t('lineName')}<input id="line-name" value={name} onInput={(e) => setName(e.currentTarget.value)} /></label>
        <label>{t('paste')}<textarea id="line-moves" rows={3} value={text} onInput={(e) => { setText(e.currentTarget.value); setMsg(null); }} /></label>
        {msg && <p class={`msg ${msg.ok ? 'good' : 'bad'}`} role="status">{msg.text}</p>}
        <button class="primary" disabled={!text.trim()}>{t('add')}</button>
      </form>
      <label class="form">{t('search')}<input id="eco-search" type="search" value={q} placeholder="Najdorf, B90…" onInput={(e) => setQ(e.currentTarget.value)} /></label>
      <ul class="list">
        {hits.map(([code, n, moves]) => (
          <li key={code + n + moves}><button class="row" onClick={() => {
            setText(moves); setName(openingName(n)); setMsg(null);
            setSide(moves.split(' ').length % 2 ? 'white' : 'black'); scrollTo({ top: 0, behavior: 'smooth' });
          }}><span><b>{openingName(n)}</b><small>{code}・{moves}</small></span></button></li>
        ))}
      </ul>
      {words.length > 0 && eco && !hits.length && <p class="fine">{t('noHits')}</p>}
    </main>
  );
}
