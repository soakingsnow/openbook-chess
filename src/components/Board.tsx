import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Side } from '../types';
import { t } from '../i18n';

export interface Arrow { from: string; to: string }
interface Props {
  fen: string;
  side: Side;
  /** from -> squares it may go to; leave out for a board you only look at */
  dests?: Map<string, string[]>;
  onMove?: (from: string, to: string) => void;
  last?: string;
  arrow?: Arrow | null;
  mark?: string | null;
  flash?: { square: string; kind: 'ok' | 'bad'; key: number } | null;
}
interface Piece { id: number; code: string; square: string }

const FILES = 'abcdefgh';
export function piecesOf(fen: string): { code: string; square: string }[] {
  const out: { code: string; square: string }[] = [];
  fen.split(' ')[0].split('/').forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch);
      else {
        out.push({ code: (ch < 'a' ? 'w' : 'b') + ch.toUpperCase(), square: FILES[f] + (8 - r) });
        f++;
      }
    }
  });
  return out;
}

/** Keeps piece identity between positions so CSS can slide them. */
let nextId = 1;
function track(prev: Piece[], fen: string): Piece[] {
  const now = piecesOf(fen);
  const left = [...prev];
  const result: Piece[] = new Array(now.length);
  now.forEach((p, i) => {
    const j = left.findIndex((q) => q.code === p.code && q.square === p.square);
    if (j >= 0) result[i] = left.splice(j, 1)[0];
  });
  now.forEach((p, i) => {
    if (result[i]) return;
    const j = left.findIndex((q) => q.code === p.code);
    result[i] = { id: j >= 0 ? left.splice(j, 1)[0].id : nextId++, ...p };
  });
  return result.sort((a, b) => a.id - b.id);
}

export function Board({ fen, side, dests, onMove, last, arrow, mark, flash }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const pieces = useRef<{ fen: string; list: Piece[] }>({ fen: '', list: [] });
  if (pieces.current.fen !== fen) pieces.current = { fen, list: track(pieces.current.list, fen) };

  const [picked, setPicked] = useState<string | null>(null);
  const drag = useRef<{ square: string; el: HTMLElement; again: boolean; moved: boolean } | null>(null);
  useLayoutEffect(() => setPicked(null), [fen]);

  const flip = side === 'black';
  const xy = (sq: string): [number, number] => {
    const f = FILES.indexOf(sq[0]), r = 8 - Number(sq[1]);
    return flip ? [7 - f, 7 - r] : [f, r];
  };
  const squareAt = (e: PointerEvent): string | null => {
    const box = root.current!.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / box.width) * 8), y = Math.floor(((e.clientY - box.top) / box.height) * 8);
    if (x < 0 || y < 0 || x > 7 || y > 7) return null;
    return flip ? FILES[7 - x] + (y + 1) : FILES[x] + (8 - y);
  };

  const down = (e: PointerEvent) => {
    if (!dests || e.button) return;
    const sq = squareAt(e);
    if (!sq) return;
    if (picked && dests.get(picked)?.includes(sq)) { setPicked(null); onMove?.(picked, sq); return; }
    if (!dests.has(sq)) { setPicked(null); return; }
    const el = root.current!.querySelector<HTMLElement>(`[data-sq="${sq}"]`);
    if (el) drag.current = { square: sq, el, again: picked === sq, moved: false };
    root.current!.setPointerCapture(e.pointerId);
    setPicked(sq);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const box = root.current!.getBoundingClientRect(), s = box.width / 8;
    const [x, y] = xy(d.square);
    const px = e.clientX - box.left - s / 2, py = e.clientY - box.top - s / 2;
    if (!d.moved && Math.hypot(px - x * s, py - y * s) < s * 0.6) return;
    d.moved = true;
    d.el.classList.add('drag');
    d.el.style.transform = `translate(${px}px, ${py}px) scale(1.25)`;
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    d.el.classList.remove('drag');
    const [x, y] = xy(d.square);
    d.el.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
    const sq = e.type === 'pointerup' ? squareAt(e) : null;
    if (d.moved && sq && dests?.get(d.square)?.includes(sq)) { setPicked(null); onMove?.(d.square, sq); }
    else if (!d.moved && d.again) setPicked(null);
  };

  const at = (sq: string) => { const [x, y] = xy(sq); return { transform: `translate(${x * 100}%, ${y * 100}%)` }; };
  const targets = picked ? dests?.get(picked) ?? [] : [];
  const occupied = new Set(pieces.current.list.map((p) => p.square));
  const ranks = flip ? '12345678' : '87654321', files = flip ? 'hgfedcba' : FILES;

  return (
    <div class={`board${dests ? ' live' : ''}`} ref={root} role="img" aria-label={`${t(side)}: ${fen.split(' ')[0]}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {last && [last.slice(0, 2), last.slice(2, 4)].map((sq) => <i key={'l' + sq} class="sq last" style={at(sq)} />)}
      {picked && <i class="sq picked" style={at(picked)} />}
      {mark && <i class="sq mark" style={at(mark)} />}
      {flash && <i key={'f' + flash.key} class={`sq flash ${flash.kind}`} style={at(flash.square)} />}
      {[...ranks].map((r, i) => <span key={'r' + r} class={`co rank ${i % 2 ? 'on-d' : 'on-l'}`} style={{ top: `${i * 12.5}%` }}>{r}</span>)}
      {[...files].map((f, i) => <span key={'c' + f} class={`co file ${i % 2 ? 'on-l' : 'on-d'}`} style={{ left: `${i * 12.5}%` }}>{f}</span>)}
      {pieces.current.list.map((p) => (
        <img key={p.id} data-sq={p.square} class="piece" src={`./pieces/${p.code}.svg`} alt="" draggable={false} style={at(p.square)} />
      ))}
      {targets.map((sq) => <i key={'t' + sq} class={`sq ${occupied.has(sq) ? 'take' : 'dot'}`} style={at(sq)} />)}
      {arrow && <ArrowSvg from={xy(arrow.from)} to={xy(arrow.to)} />}
    </div>
  );
}

function ArrowSvg({ from, to }: { from: [number, number]; to: [number, number] }) {
  const [x1, y1] = [from[0] + 0.5, from[1] + 0.5], [x2, y2] = [to[0] + 0.5, to[1] + 0.5];
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const [bx, by] = [x2 - ux * 0.38, y2 - uy * 0.38];
  const w = 0.24;
  return (
    <svg class="arrow" viewBox="0 0 8 8" aria-hidden="true">
      <line x1={x1 + ux * 0.3} y1={y1 + uy * 0.3} x2={bx} y2={by} />
      <polygon points={`${x2 + ux * 0.06},${y2 + uy * 0.06} ${bx - uy * w},${by + ux * w} ${bx + uy * w},${by - ux * w}`} />
    </svg>
  );
}
