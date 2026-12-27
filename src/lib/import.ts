import type { Game } from '../types';
import { cleanSans } from './chess';

/** Only public game records are read. No password or login is ever needed. */
export class ImportError extends Error {
  constructor(public code: 'notfound' | 'busy' | 'network' | 'empty') { super(code); }
}

const PLIES = 30;

async function get(url: string, headers?: Record<string, string>): Promise<Response> {
  let res: Response;
  try { res = await fetch(url, { headers }); } catch { throw new ImportError('network'); }
  if (res.status === 404) throw new ImportError('notfound');
  if (res.status === 429) throw new ImportError('busy');
  if (!res.ok) throw new ImportError('network');
  return res;
}

const DRAWS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);

export function fromChessCom(g: any, user: string): Game | null {
  if (g.rules !== 'chess' || !g.pgn || /\[SetUp "1"\]/.test(g.pgn)) return null;
  const white = g.white?.username?.toLowerCase() === user.toLowerCase();
  const result: string = (white ? g.white : g.black)?.result ?? '';
  return {
    id: 'c:' + (g.uuid ?? g.url),
    side: white ? 'white' : 'black',
    score: result === 'win' ? 1 : DRAWS.has(result) ? 0.5 : 0,
    moves: cleanSans(g.pgn).slice(0, PLIES),
    time: g.end_time ?? 0,
  };
}

export async function importChessCom(user: string, max: number, onProgress: (n: number) => void): Promise<Game[]> {
  const base = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games/archives`;
  const months: string[] = (await (await get(base)).json()).archives ?? [];
  const out: Game[] = [];
  // One request at a time, newest month first, which is what Chess.com asks of clients.
  for (const url of months.reverse()) {
    const { games = [] } = await (await get(url)).json();
    for (const g of games.reverse()) {
      const game = fromChessCom(g, user);
      if (game && game.moves.length > 3) out.push(game);
      if (out.length >= max) break;
    }
    onProgress(out.length);
    if (out.length >= max) break;
  }
  if (!out.length) throw new ImportError('empty');
  return out;
}

export function fromLichess(g: any, user: string): Game | null {
  if (g.variant !== 'standard' || !g.moves) return null;
  const white = g.players?.white?.user?.name?.toLowerCase() === user.toLowerCase();
  return {
    id: 'l:' + g.id,
    side: white ? 'white' : 'black',
    score: !g.winner ? 0.5 : (g.winner === 'white') === white ? 1 : 0,
    moves: g.moves.split(' ').slice(0, PLIES),
    time: Math.floor((g.createdAt ?? 0) / 1000),
  };
}

export async function importLichess(user: string, max: number, onProgress: (n: number) => void): Promise<Game[]> {
  const q = `max=${max}&perfType=bullet,blitz,rapid,classical,correspondence`;
  const res = await get(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?${q}`, { Accept: 'application/x-ndjson' });
  const out: Game[] = [];
  const take = (row: string) => {
    if (!row.trim()) return;
    const game = fromLichess(JSON.parse(row), user);
    if (game && game.moves.length > 3) out.push(game);
  };
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const rows = buf.split('\n');
      buf = rows.pop()!;
      rows.forEach(take);
      onProgress(out.length);
    }
  } catch { throw new ImportError('network'); }
  take(buf);
  if (!out.length) throw new ImportError('empty');
  return out;
}

/** PGN file with many games. The user is whoever appears in most of them. */
export function fromPgn(text: string, known: string[] = []): Game[] {
  const blocks = text.replace(/\r/g, '').split(/\n(?=\[Event )/).filter((b) => /\[White /.test(b));
  const tag = (b: string, name: string) => b.match(new RegExp(`\\[${name} "([^"]*)"\\]`))?.[1] ?? '';
  const count = new Map<string, number>();
  for (const b of blocks)
    for (const n of [tag(b, 'White'), tag(b, 'Black')]) count.set(n.toLowerCase(), (count.get(n.toLowerCase()) ?? 0) + 1);
  const user = known.map((k) => k.toLowerCase()).find((k) => count.has(k))
    ?? [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  return blocks.flatMap((b, i) => {
    if (tag(b, 'FEN') || ![tag(b, 'White'), tag(b, 'Black')].some((n) => n.toLowerCase() === user)) return [];
    const white = tag(b, 'White').toLowerCase() === user;
    const r = tag(b, 'Result');
    const moves = cleanSans(b).slice(0, PLIES);
    if (moves.length < 4 || !/^(1-0|0-1|1\/2-1\/2)$/.test(r)) return []; // unfinished games have no score
    return [{
      id: 'p:' + (tag(b, 'Site') + tag(b, 'Link') + tag(b, 'UTCDate') + tag(b, 'UTCTime') || String(i)),
      side: white ? 'white' as const : 'black' as const,
      score: r === '1-0' ? (white ? 1 : 0) : r === '0-1' ? (white ? 0 : 1) : 0.5,
      moves, time: Math.floor((Date.parse(`${tag(b, 'UTCDate').replace(/\./g, '-')}T${tag(b, 'UTCTime') || '00:00:00'}Z`) || 0) / 1000),
    }];
  });
}
