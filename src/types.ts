export type Lang = 'zh' | 'en';
export type Side = 'white' | 'black';
export type Text = Record<Lang, string>;

export interface Move { san: string; uci: string; note?: Text }
export interface Line { id: string; name: Text; plan?: Text; moves: Move[] }
export interface Course {
  id: string; side: Side; level: number; eco: string;
  name: Text; intro: Text; match: string[]; lines: Line[];
}

/** One finished game, reduced to what opening analysis needs. */
export interface Game {
  id: string;
  side: Side;
  /** 1 win, 0.5 draw, 0 loss, from the user's point of view */
  score: number;
  moves: string[];
  time: number;
}
