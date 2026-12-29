import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { Chess } from 'chess.js';
import courses from '../src/data/generated/courses.json';
import type { Course, Game } from '../src/types';
import { analyse, nameOf, type Eco } from '../src/lib/analyse';
import { cleanSans, fensOf, fitting, isMine, parseMoves, posKey } from '../src/lib/chess';
import { fromChessCom, fromLichess, fromPgn } from '../src/lib/import';
import { grade, INTERVALS, today } from '../src/lib/srs';
import { completed, expectedSans, isStageDue, judge, openLines } from '../src/lib/mixed';

const eco: Eco = JSON.parse(fs.readFileSync('src/data/generated/eco.json', 'utf8'));
const all = courses as Course[];
const game = (side: 'white' | 'black', moves: string, score = 1, id = moves + Math.random()): Game => ({ id, side, score, moves: moves.split(' '), time: 0 });

describe('content', () => {
  it('has text in both languages for every own move and never mixes them up', () => {
    const han = /[\u4e00-\u9fff]/;
    for (const c of all) for (const l of c.lines) {
      expect(han.test(l.plan!.zh) && !han.test(l.plan!.en), `${c.id}/${l.id} plan`).toBe(true);
      l.moves.forEach((m, i) => {
        if (isMine(i, c.side)) expect(m.note, `${c.id}/${l.id} ${m.san}`).toBeTruthy();
        if (m.note) { expect(m.note.zh, m.san).toMatch(han); expect(m.note.en, m.san).not.toMatch(han); }
      });
    }
  });
  it('contains no Simplified-only characters in Chinese text', () => {
    const simplified = '开关进边对应发还这们说从时间阵变击护马车线轻弃势优稳选择计划经过点东样没';
    const zh = JSON.stringify(all).match(/"zh":"[^"]*"/g)!.join('');
    expect([...simplified].filter((ch) => zh.includes(ch))).toEqual([]);
  });
  it('reaches a match position in every course', () => {
    for (const c of all) expect(c.lines.some((l) => fensOf(l.moves).some((f) => c.match.includes(posKey(f)))), c.id).toBe(true);
  });
});

describe('analysis', () => {
  it('names an opening by its last known position', () => {
    expect(nameOf(fensOf(parseMoves('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6')), eco)).toContain('Najdorf');
  });
  it('counts openings and finds where the user leaves the book', async () => {
    const games = [
      ...[1, 0, 0].map((s) => game('white', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 d3 Nxc4', s)),
      game('white', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6', 0.5),
      game('black', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', 1),
    ];
    const r = await analyse(games, all, eco);
    expect(r.openings[0]).toMatchObject({ family: 'Italian Game', side: 'white', games: 4, score: 1.5 });
    expect(r.courses.italian.games).toBe(4);
    expect(r.courses['caro-kann'].games).toBe(1);
    expect(r.slips[0]).toMatchObject({ courseId: 'italian', played: 'd3', expected: 'Bb5+', games: 3 });
    expect(r.slips.every((s) => new Chess(s.fen).moves().includes(s.expected))).toBe(true);
  });
  it('does not call a different first move a slip', async () => {
    const r = await analyse([1, 1, 1].map((s) => game('white', 'd4 d5 c4 e6 Nc3 Nf6', s)), all, eco);
    expect(r.slips.filter((s) => s.expected === 'e4' || s.expected === 'c4')).toEqual([]);
  });
});

describe('choices', () => {
  it('treats 2.Nf3 against the Sicilian as a choice, but a later change as a slip', async () => {
    const open = [1, 1].map((s) => game('white', 'e4 c5 Nf3 d6 d4 cxd4', s));
    expect((await analyse(open, all, eco)).slips).toEqual([]);
    const late = [1, 1].map((s) => game('white', 'e4 c5 c3 Nf6 d3 Nc6', s));
    expect((await analyse(late, all, eco)).slips[0]).toMatchObject({ courseId: 'alapin', played: 'd3', expected: 'e5' });
  });
});

describe('import', () => {
  it('reads Chess.com games', () => {
    const g = { rules: 'chess', uuid: 'x', end_time: 5, white: { username: 'Me', result: 'resigned' }, black: { username: 'You', result: 'win' },
      pgn: '[Event "Live"]\n[White "Me"]\n\n1. e4 {[%clk 0:03:00]} 1... c5 {[%clk 0:02:59.1]} 2. Nf3 {[%clk 0:02:58]} 0-1' };
    expect(fromChessCom(g, 'me')).toMatchObject({ side: 'white', score: 0, moves: ['e4', 'c5', 'Nf3'] });
    expect(fromChessCom(g, 'you')).toMatchObject({ side: 'black', score: 1 });
    expect(fromChessCom({ ...g, rules: 'chess960' }, 'me')).toBeNull();
  });
  it('reads Lichess games', () => {
    const g = { id: 'a', variant: 'standard', winner: 'black', moves: 'e4 e5', createdAt: 9000, players: { white: { user: { name: 'A' } }, black: { user: { name: 'B' } } } };
    expect(fromLichess(g, 'b')).toMatchObject({ side: 'black', score: 1, time: 9 });
    expect(fromLichess({ ...g, winner: undefined }, 'a')?.score).toBe(0.5);
  });
  it('finds the user in a PGN file', () => {
    const one = (w: string, b: string, r: string, n: number) => `[Event "x"]\n[Site "s${n}"]\n[White "${w}"]\n[Black "${b}"]\n[Result "${r}"]\n\n1. e4 e5 2. Nf3 Nc6 ${r}\n\n`;
    const gs = fromPgn(one('Me', 'A', '1-0', 1) + one('B', 'Me', '1-0', 2) + one('Me', 'C', '1/2-1/2', 3) + one('Me', 'D', '*', 4));
    expect(gs.map((g) => [g.side, g.score])).toEqual([['white', 1], ['black', 0], ['white', 0.5]]);
  });
  it('cleans PGN noise', () => {
    expect(cleanSans('1. e4! (1. d4 d5 (1... Nf6)) e5?! $2 2. Nf3 *')).toEqual(['e4', 'e5', 'Nf3']);
    expect(() => parseMoves('1. e4 e5 2. Ke3')).toThrow('Ke3');
  });
});

describe('training', () => {
  it('keeps every line that fits, for surprise drills', () => {
    const italian = all.find((c) => c.id === 'italian')!;
    expect(fitting(italian, ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6']).map((l) => l.id)).toEqual(['two-knights', 'fried-liver']);
  });
  it('spaces reviews out, and brings mistakes back tomorrow', () => {
    let p = grade(undefined, 0, 100);
    expect(p).toMatchObject({ level: 1, due: 101 });
    p = grade(p, 0, 101); expect(p.due).toBe(101 + INTERVALS[1]);
    const early = grade(p, 0, 102); expect(early).toMatchObject({ level: p.level, due: p.due });
    expect(grade(p, 2, 104)).toMatchObject({ level: 0, due: 105 });
    for (let i = 0; i < 20; i++) p = grade(p, 0, p.due);
    expect(p.level).toBe(INTERVALS.length);
  });
  it('uses the local calendar day', () => {
    expect(today(new Date(2026, 0, 2, 0, 5)) - today(new Date(2026, 0, 1, 23, 55))).toBe(1);
  });
});

describe('mixed review', () => {
  const vienna = all.find((c) => c.id === 'vienna')!;
  const line = (id: string) => vienna.lines.find((l) => l.id === id)!;

  it('tests every line of every course exactly once', () => {
    for (const course of all) for (let seed = 0; seed < 5; seed++) {
      let pool = course.lines, rounds = 0;
      const seen: string[] = [];
      while (pool.length) {
        const played: string[] = [];
        for (let open = openLines(pool, played); open.length; open = openLines(pool, played)) {
          const san = open[(seed + rounds + played.length) % open.length].moves[played.length].san;
          expect(judge(pool, course.lines, played, san)).toBe('ok');
          played.push(san);
        }
        const done = completed(pool, played);
        expect(done.length, course.id).toBeGreaterThan(0);
        seen.push(...done.map((l) => l.id));
        pool = pool.filter((l) => !done.includes(l));
        expect(++rounds).toBeLessThanOrEqual(course.lines.length);
      }
      expect(seen.sort()).toEqual(course.lines.map((l) => l.id).sort());
    }
  });
  it('accepts a move from an already tested line as known, not wrong', () => {
    const italian = all.find((c) => c.id === 'italian')!;
    const [slow, centre] = ['pianissimo', 'center'].map((id) => italian.lines.find((l) => l.id === id)!);
    const played = 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6'.split(' ');
    expect(judge([slow, centre], [slow, centre], played, 'd3')).toBe('ok');
    expect(judge([centre], [slow, centre], played, 'd3')).toBe('known');
    expect(judge([centre], [centre], played, 'd3')).toBe('wrong');
    expect(expectedSans([slow, centre], played)).toBe('d3 / d4');
  });
  it('only lets the opponent play lines that are in the review', () => {
    const pool = [line('gambit'), line('accepted'), line('qg4')];
    const replies = (played: string) => new Set(openLines(pool, played.split(' ')).map((l) => l.moves[played.split(' ').length].san));
    expect(replies('e4 e5 Nc3')).toEqual(new Set(['Nf6', 'Nc6']));
    expect(replies('e4 e5 Nc3 Nf6 f4')).toEqual(new Set(['d5', 'exf4']));
    expect(replies('e4 e5 Nc3 Nc6 Bc4 Bc5 Qg4')).toEqual(new Set(['g6'])); // the trap line was not learned
  });
  it('counts a line that is the start of a longer one', () => {
    const long = line('gambit'), short = { ...long, id: 'short', moves: long.moves.slice(0, 5) };
    expect(completed([short, long], long.moves.map((m) => m.san)).map((l) => l.id)).toEqual(['short', 'gambit']);
  });
  it('asks for a stage review after new lines or a week', () => {
    expect(isStageDue(1, undefined, 10)).toBe(false);
    expect(isStageDue(2, undefined, 10)).toBe(true);
    expect(isStageDue(2, { day: 10, lines: 2 }, 12)).toBe(false);
    expect(isStageDue(3, { day: 10, lines: 2 }, 12)).toBe(true);
    expect(isStageDue(2, { day: 10, lines: 2 }, 17)).toBe(true);
  });
});
