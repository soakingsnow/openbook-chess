import type { ComponentChildren } from 'preact';
import { t } from '../i18n';

const PATHS: Record<string, string> = {
  home: 'M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z',
  openings: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
  games: 'M5 20V11M12 20V4M19 20v-6',
  prefs: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5',
  back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6 6 18', next: 'M9 5l7 7-7 7', down: 'M6 9l6 6 6-6',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
};
export function Icon({ name }: { name: string }) {
  return <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}

export function Top({ title, back, children }: { title: string; back?: string; children?: ComponentChildren }) {
  return (
    <header class="top">
      {back && <a class="iconbtn" href={back} aria-label={t('back')}><Icon name="back" /></a>}
      <h1>{title}</h1>
      {children}
    </header>
  );
}

export function Seg<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void;
}) {
  return (
    <div class="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)}>{text}</button>
      ))}
    </div>
  );
}

/** Small squares, one per line of a course: filled when learned, ringed when due. */
export function Pips({ states }: { states: ('new' | 'ok' | 'due' | 'bad')[] }) {
  return <span class="pips" aria-hidden="true">{states.map((s, i) => <i key={i} class={s} />)}</span>;
}
