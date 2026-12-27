import { useState } from 'preact/hooks';
import { Seg, Top } from '../components/ui';
import { exportBackup, importBackup, resetAll, update, type State } from '../lib/store';
import { t } from '../i18n';

export function Prefs({ s }: { s: State }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [text, setText] = useState('');
  const [sure, setSure] = useState(false);
  const copy = async () => {
    const data = exportBackup();
    try { await navigator.clipboard.writeText(data); setMsg({ ok: true, text: t('copied') }); }
    catch { setText(data); setMsg({ ok: false, text: t('copyFail') }); }
  };
  const restore = () => {
    try { importBackup(text); setText(''); setMsg({ ok: true, text: t('restored') }); }
    catch { setMsg({ ok: false, text: t('badBackup') }); }
  };
  return (
    <main class="page narrow">
      <Top title={t('prefs')} />
      <h2>{t('language')}</h2>
      <Seg label={t('language')} value={s.lang} options={[['zh', '繁體中文'], ['en', 'English']]} onChange={(lang) => update({ lang })} />
      <h2>{t('theme')}</h2>
      <Seg label={t('theme')} value={s.theme} options={[['auto', t('auto')], ['light', t('light')], ['dark', t('dark')]]} onChange={(theme) => update({ theme })} />
      <h2>{t('install')}</h2>
      <p>{t('installIos')}</p><p>{t('installAndroid')}</p><p class="fine">{t('installAfter')}</p>
      <h2>{t('backup')}</h2>
      <p>{t('backupText')}</p>
      <div class="acts"><button onClick={copy}>{t('copy')}</button></div>
      <div class="form">
        <textarea id="backup-text" rows={3} aria-label={t('restoreHint')} placeholder={t('restoreHint')} value={text} onInput={(e) => setText(e.currentTarget.value)} />
        {msg && <p class={`msg ${msg.ok ? 'good' : 'bad'}`} role="status">{msg.text}</p>}
        <button disabled={!text.trim()} onClick={restore}>{t('restore')}</button>
      </div>
      <button class="danger" onClick={() => { if (sure) resetAll(); setSure(!sure); }} onBlur={() => setSure(false)}>{sure ? t('resetSure') : t('reset')}</button>
      <h2>{t('about')}</h2>
      <p class="fine">{t('aboutText')}</p>
    </main>
  );
}
