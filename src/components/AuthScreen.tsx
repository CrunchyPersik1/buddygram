import { useState } from 'react';
import { signIn, signUp } from '../lib/api';
import { translateAuthError } from '../lib/utils';
import { IconArrowRight } from './Icons';

type Mode = 'login' | 'register';

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    const u = username.trim().toLowerCase();

    try {
      setBusy(true);
      if (mode === 'register') {
        if (!/^[a-z0-9_]{3,20}$/.test(u)) {
          throw new Error('Username: 3–20 символов, только латиница, цифры и _');
        }
        if (displayName.trim().length < 1) throw new Error('Введи, как тебя показывать');
        if (password.length < 6) throw new Error('Пароль минимум 6 символов');

        const data = await signUp(u, password, displayName);
        if (!data.session) {
          setNotice(
            'Аккаунт создан, но Supabase требует подтверждение e-mail. Отключи «Confirm email» в Authentication → Sign In / Providers → Email, и войди.',
          );
        }
      } else {
        if (!u || !password) throw new Error('Заполни username и пароль');
        await signIn(u, password);
      }
    } catch (err) {
      setError(translateAuthError((err as Error).message));
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError('');
    setNotice('');
  }

  return (
    <div className="auth-page">
      <div className="glow glow-a" />
      <div className="glow glow-b" />

      <div className="auth-hero">
        <div className="brand brand-lg">
          <span className="brand-mark" />
          <span className="brand-name">
            Buddy<span>Gram</span>
          </span>
        </div>

        <h1 className="hero-title">
          Переписка,
          <br />
          которая <em>звучит</em>.
        </h1>
        <p className="hero-lead">
          Текстовые и голосовые сообщения, поиск людей по username, живые диалоги в реальном времени.
        </p>

        <div className="hero-chat">
          <div className="hero-row them">
            <div className="hero-bubble">Привет! Ты уже тут?</div>
          </div>
          <div className="hero-row me">
            <div className="hero-bubble mine">
              <span className="mini-wave">
                {Array.from({ length: 14 }).map((_, i) => (
                  <i key={i} style={{ height: `${6 + ((i * 7) % 14)}px` }} />
                ))}
              </span>
              <span className="mini-dur">0:04</span>
            </div>
          </div>
          <div className="hero-row them">
            <div className="hero-bubble">Голосовое дошло моментально 🔥</div>
          </div>
        </div>
      </div>

      <div className="auth-card">
        <div className="tabs">
          <button
            type="button"
            className={`tab${mode === 'login' ? ' active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Вход
          </button>
          <button
            type="button"
            className={`tab${mode === 'register' ? ' active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Регистрация
          </button>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label className="field">
            <span className="label">Username</span>
            <div className="input-prefix">
              <span>@</span>
              <input
                className="input"
                placeholder="buddy"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={20}
              />
            </div>
          </label>

          {mode === 'register' ? (
            <label className="field">
              <span className="label">Как тебя показывать</span>
              <input
                className="input"
                placeholder="Алекс"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={40}
              />
            </label>
          ) : null}

          <label className="field">
            <span className="label">Пароль</span>
            <input
              className="input"
              type="password"
              placeholder="минимум 6 символов"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>

          {error ? <div className="alert alert-error">{error}</div> : null}
          {notice ? <div className="alert alert-warn">{notice}</div> : null}

          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Секунду…' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
            {!busy ? <IconArrowRight size={18} /> : null}
          </button>
        </form>

        <p className="auth-foot">
          {mode === 'login' ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}
          <button type="button" className="link" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Зарегистрируйся' : 'Войди'}
          </button>
        </p>
      </div>
    </div>
  );
}
