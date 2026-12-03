import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { normalizeUrl, saveConfig, isEnvConfig } from '../lib/config';
import { resetSupabase } from '../lib/supabase';
import { IconArrowRight } from './Icons';

type Props = { onDone: () => void };

export default function SetupScreen({ onDone }: Props) {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function check() {
    setError('');
    const cleanUrl = normalizeUrl(url);
    const cleanKey = key.trim();
    if (!/^https?:\/\/.+/.test(cleanUrl)) {
      setError('URL должен начинаться с https:// и выглядеть так: https://xxxx.supabase.co');
      return;
    }
    if (cleanKey.length < 30) {
      setError('Anon key слишком короткий — скопируй его целиком');
      return;
    }
    setBusy(true);
    try {
      const probe = createClient(cleanUrl, cleanKey, { auth: { persistSession: false } });
      const { error: dbError } = await probe.from('profiles').select('id').limit(1);

      if (dbError) {
        const msg = (dbError.message || '').toLowerCase();
        if (msg.includes('invalid api key') || msg.includes('no api key') || dbError.code === '401') {
          throw new Error('Anon key не подходит к этому проекту. Скопируй ключ из Project Settings → API.');
        }
        if (msg.includes('does not exist') || dbError.code === '42P01' || dbError.code === 'PGRST205') {
          throw new Error('Ключи верные, но таблиц нет. Запусти supabase/schema.sql в SQL Editor.');
        }
        if (msg.includes('row-level security') || dbError.code === '42501') {
          // таблица есть, RLS просто закрыл анонимный доступ — это нормально
        } else {
          throw new Error(dbError.message);
        }
      }

      saveConfig({ url: cleanUrl, key: cleanKey });
      resetSupabase();
      onDone();
    } catch (e) {
      const msg = (e as Error).message || 'Не удалось подключиться';
      setError(/failed to fetch|networkerror/i.test(msg) ? 'Не открывается URL проекта. Проверь адрес.' : msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="setup-page">
      <div className="glow glow-a" />
      <div className="glow glow-b" />

      <div className="setup-card">
        <div className="brand brand-lg">
          <span className="brand-mark" />
          <span className="brand-name">
            Buddy<span>Gram</span>
          </span>
        </div>

        <h1 className="setup-title">Подключи свой Supabase</h1>
        <p className="setup-lead">
          Приложению нужен проект Supabase — там живут аккаунты, сообщения и голосовые. Займёт 3 минуты.
        </p>

        <ol className="steps">
          <li>
            <b>Создай проект</b> на{' '}
            <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">
              supabase.com/dashboard
            </a>
          </li>
          <li>
            <b>SQL Editor → New query</b>, вставь скрипт <code>supabase/schema.sql</code> и нажми Run
          </li>
          <li>
            <b>Project Settings → API</b>, скопируй <code>Project URL</code> и <code>anon public</code> ключ
          </li>
          <li>
            <b>Authentication → Sign In / Providers → Email</b>: выключи <code>Confirm email</code>
          </li>
        </ol>

        <div className="setup-form">
          <label className="field">
            <span className="label">Project URL</span>
            <input
              className="input"
              placeholder="https://abcdefgh.supabase.co"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              spellCheck={false}
              autoCapitalize="off"
            />
          </label>

          <label className="field">
            <span className="label">Anon public key</span>
            <textarea
              className="input input-area"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={key}
              onChange={(e) => setKey(e.target.value)}
              spellCheck={false}
              rows={3}
            />
          </label>

          {error ? <div className="alert alert-error">{error}</div> : null}

          <button className="btn btn-primary btn-block" onClick={check} disabled={busy}>
            {busy ? 'Проверяю…' : 'Подключить'}
            {!busy ? <IconArrowRight size={18} /> : null}
          </button>

          <p className="setup-note">
            {isEnvConfig()
              ? 'Ключи уже заданы в переменных окружения — этот экран можно пропустить.'
              : 'Ключи хранятся только в этом браузере (localStorage). Anon key публичный — так и задумано.'}
          </p>
        </div>
      </div>

      <div className="setup-side">
        <div className="setup-side-bubble b1">Привет! Слышно хорошо?</div>
        <div className="setup-side-bubble b2">🎤 0:07</div>
        <div className="setup-side-bubble b3">Работает с телефона и ноута</div>
      </div>
    </div>
  );
}
