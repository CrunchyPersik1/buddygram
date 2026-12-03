import { useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { createProfile } from '../lib/api';
import type { Profile } from '../lib/types';
import { translateAuthError } from '../lib/utils';
import { IconArrowRight } from './Icons';

export default function ProfileSetup({ session, onDone }: { session: Session; onDone: (p: Profile) => void }) {
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(u)) {
      setError('Username: 3–20 символов, латиница, цифры и _');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const profile = await createProfile(session.user.id, u, displayName.trim() || u);
      onDone(profile);
    } catch (err) {
      setError(translateAuthError((err as Error).message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="setup-page center">
      <div className="glow glow-a" />
      <div className="setup-card narrow">
        <div className="brand">
          <span className="brand-mark" />
          <span className="brand-name">
            Buddy<span>Gram</span>
          </span>
        </div>
        <h1 className="setup-title">Последний шаг</h1>
        <p className="setup-lead">Придумай username — по нему тебя будут находить другие.</p>

        <form onSubmit={submit} className="auth-form">
          <label className="field">
            <span className="label">Username</span>
            <div className="input-prefix">
              <span>@</span>
              <input
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="buddy"
                maxLength={20}
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>
          </label>
          <label className="field">
            <span className="label">Имя</span>
            <input
              className="input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Алекс"
              maxLength={40}
            />
          </label>
          {error ? <div className="alert alert-error">{error}</div> : null}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Сохраняю…' : 'Готово'}
            {!busy ? <IconArrowRight size={18} /> : null}
          </button>
        </form>
      </div>
    </div>
  );
}
