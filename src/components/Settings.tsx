import { useState } from 'react';
import { signOut, updateProfile } from '../lib/api';
import { clearConfig, isEnvConfig } from '../lib/config';
import { resetSupabase } from '../lib/supabase';
import type { Profile } from '../lib/types';
import Avatar from './Avatar';
import { IconCheck, IconClose, IconLogout, IconTrash } from './Icons';

type Props = {
  profile: Profile;
  onClose: () => void;
  onProfileChange: (p: Profile) => void;
};

export default function Settings({ profile, onClose, onProfileChange }: Props) {
  const [name, setName] = useState(profile.display_name);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (!name.trim() || name.trim() === profile.display_name) return;
    setBusy(true);
    setError('');
    try {
      await updateProfile(profile.id, { display_name: name.trim() });
      onProfileChange({ ...profile, display_name: name.trim() });
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1600);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function changeProject() {
    if (!window.confirm('Отключить текущий Supabase и ввести другой проект? Аккаунт останется в базе.')) return;
    clearConfig();
    resetSupabase();
    window.location.reload();
  }

  async function logout() {
    await signOut();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Профиль</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <IconClose size={18} />
          </button>
        </div>

        <div className="settings-me">
          <Avatar profile={profile} size={64} />
          <div>
            <div className="settings-name">{profile.display_name}</div>
            <div className="settings-username">@{profile.username}</div>
          </div>
        </div>

        <label className="field">
          <span className="label">Отображаемое имя</span>
          <input
            className="input"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void save();
            }}
          />
        </label>

        {error ? <div className="alert alert-error">{error}</div> : null}

        <button className="btn btn-primary btn-block" onClick={() => void save()} disabled={busy}>
          {saved ? (
            <>
              Сохранено <IconCheck size={17} />
            </>
          ) : busy ? (
            'Сохраняю…'
          ) : (
            'Сохранить'
          )}
        </button>

        <div className="settings-sep" />

        <button className="settings-row" onClick={() => void logout()}>
          <IconLogout size={18} />
          <span>Выйти из аккаунта</span>
        </button>

        {!isEnvConfig() ? (
          <button className="settings-row danger" onClick={changeProject}>
            <IconTrash size={18} />
            <span>Сменить проект Supabase</span>
          </button>
        ) : null}

        <div className="settings-version">BuddyGram 1.0 · Supabase + Realtime</div>
      </div>
    </div>
  );
}
