import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource-variable/schibsted-grotesk/index.css';
import './styles.css';
import { Icon } from './components/ui';
import { findCourse, useStore } from './lib/store';
import { getSession } from './session';
import { t } from './i18n';
import { Home } from './screens/Home';
import { CoursePage, Openings } from './screens/Openings';
import { Library } from './screens/Library';
import { Games } from './screens/Games';
import { Prefs } from './screens/Prefs';
import { Train } from './screens/Train';

const TABS = ['home', 'openings', 'games', 'prefs'] as const;

function App() {
  const { state: s, saved } = useStore();
  const [route, setRoute] = useState(location.hash.slice(1) || 'home');
  useEffect(() => {
    const f = () => { setRoute(location.hash.slice(1) || 'home'); scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    document.documentElement.lang = s.lang === 'zh' ? 'zh-Hant' : 'en';
    if (s.theme === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = s.theme;
  }, [s.lang, s.theme]);

  const session = getSession();
  if (route === 'train' && session) return <Train key={session as any} session={session} />;

  const course = route.startsWith('course-') ? findCourse(s, route.slice(7)) : undefined;
  const tab = course || route === 'library' ? 'openings' : (TABS as readonly string[]).includes(route) ? route : 'home';
  return (
    <>
      {course ? <CoursePage key={course.id} s={s} course={course} />
        : route === 'library' ? <Library s={s} />
          : tab === 'openings' ? <Openings s={s} />
            : tab === 'games' ? <Games s={s} saved={saved} />
              : tab === 'prefs' ? <Prefs s={s} />
                : <Home s={s} />}
      <nav class="tabs">
        {TABS.map((x) => <a key={x} href={`#${x}`} aria-current={x === tab ? 'page' : undefined}><Icon name={x} />{t(x)}</a>)}
      </nav>
    </>
  );
}

render(<App />, document.getElementById('app')!);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* works online without it */ });
}
