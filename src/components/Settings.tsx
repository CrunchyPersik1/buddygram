import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  claimBonus,
  fetchGifts,
  fetchProfiles,
  isAdmin,
  isUsernameFree,
  publicMediaUrl,
  signOut,
  updateProfile,
  uploadImage,
} from '../lib/api';
import { clearConfig, isEnvConfig } from '../lib/config';
import { resetSupabase } from '../lib/supabase';
import { BANNERS, FRAMES, bannerClass, frameClass } from '../lib/looks';
import { GIFTS, NFT_GIFTS, RARITY_GRADIENT, RARITY_LABEL, fmtBuddy, giftById } from '../lib/gifts';
import { THEMES, applyTheme } from '../lib/theme';
import type { Message, Profile, ProfilePatch } from '../lib/types';
import { shrinkImage } from '../lib/utils';

import Avatar from './Avatar';
import GiftView from './GiftView';
import ProfileBanner, { BannerSwatch } from './ProfileBanner';
import {
  IconAt,
  IconBack,
  IconCamera,
  IconCheck,
  IconChevronRight,
  IconClose,
  IconCoin,
  IconGift,
  IconImage,
  IconLogout,
  IconPalette,
  IconPlus,
  IconSparkle,
  IconTrash,
  IconUser,
} from './Icons';

const AdminPanel = lazy(() => import('./AdminPanel'));
const GiftDetail = lazy(() => import('./GiftDetail'));

type Section = 'profile' | 'appearance' | 'gifts' | 'themes' | 'account';

type Props = {
  profile: Profile;
  onClose: () => void;
  onProfileChange: (p: Profile) => void;
  onToast: (message: string) => void;
};

const NAV: Array<{ id: Section; label: string; icon: (p: { size?: number }) => JSX.Element }> = [
  { id: 'profile', label: 'Мой профиль', icon: IconUser },
  { id: 'appearance', label: 'Оформление', icon: IconPalette },
  { id: 'gifts', label: 'Подарки', icon: IconGift },
  { id: 'themes', label: 'Темы', icon: IconSparkle },
  { id: 'account', label: 'Аккаунт', icon: IconAt },
];

const TITLES: Record<Section, string> = {
  profile: 'Мой профиль',
  appearance: 'Оформление',
  gifts: 'Подарки',
  themes: 'Темы',
  account: 'Аккаунт',
};

export default function Settings({ profile, onClose, onProfileChange, onToast }: Props) {
  const [section, setSection] = useState<Section>('profile');
  const [mobileDetail, setMobileDetail] = useState(false);
  const [draft, setDraft] = useState<Profile>(profile);
  const [name, setName] = useState(profile.display_name);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [extras, setExtras] = useState<string[]>(profile.extra_usernames ?? []);
  const [newUser, setNewUser] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);

  const [gifts, setGifts] = useState<Message[] | null>(null);
  const [activeGift, setActiveGift] = useState<Message | null>(null);
  const [admin, setAdmin] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [senders, setSenders] = useState<Record<string, Profile>>({});
  const [bonusBusy, setBonusBusy] = useState(false);

  const avatarInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let alive = true;
    isAdmin()
      .then((ok) => {
        if (alive) setAdmin(ok);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (section !== 'gifts' || gifts) return;
    let alive = true;
    fetchGifts(profile.id)
      .then(async (list) => {
        if (!alive) return;
        // сначала подтягиваем отправителей, и только потом ставим gifts:
        // иначе смена gifts перезапускает эффект и отменяет setSenders
        const ids = [...new Set(list.map((g) => g.sender_id))];
        const map: Record<string, Profile> = {};
        if (ids.length) {
          const ps = await fetchProfiles(ids).catch(() => []);
          ps.forEach((p) => (map[p.id] = p));
        }
        if (!alive) return;
        setSenders(map);
        setGifts(list);
      })
      .catch(() => {
        if (alive) setGifts([]);
      });
    return () => {
      alive = false;
    };
  }, [section, gifts, profile.id]);

  async function patch(next: ProfilePatch, label = 'save'): Promise<Profile | null> {
    setBusy(label);
    setError('');
    try {
      const updated = await updateProfile(profile.id, next);
      setDraft(updated);
      onProfileChange(updated);
      return updated;
    } catch (e) {
      setError((e as Error).message || 'Не сохранилось');
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function saveProfile() {
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Имя не может быть пустым');
      return;
    }
    const updated = await patch(
      { display_name: cleanName, bio: bio.trim(), extra_usernames: extras },
      'profile',
    );
    if (updated) {
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 1600);
      onToast('Профиль обновлён');
    }
  }

  async function onImage(file: File | undefined, kind: 'avatar' | 'banner') {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Нужна картинка: jpg, png или webp');
      return;
    }
    setBusy(kind);
    setError('');
    try {
      const blob = await shrinkImage(file, kind === 'banner' ? 1600 : 900, kind === 'banner' ? 0.82 : 0.88);
      const path = await uploadImage(profile.id, blob, kind === 'banner' ? 'banners' : 'avatars');
      await patch(kind === 'banner' ? { banner_url: path } : { avatar_url: path });
      onToast(kind === 'banner' ? 'Баннер обновлён' : 'Аватар обновлён');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function addUsername() {
    const u = newUser.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9_]{3,20}$/.test(u)) {
      setError('Юзернейм: 3–20 символов, латиница, цифры и _');
      return;
    }
    if (u === draft.username) {
      setError('Это уже главный юзернейм');
      return;
    }
    if (extras.includes(u)) {
      setError('Такой юзернейм уже добавлен');
      return;
    }
    if (extras.length >= 11) {
      setError('Максимум 11 дополнительных юзернеймов');
      return;
    }
    setError('');
    setBusy('check');
    const free = await isUsernameFree(u);
    setBusy(null);
    if (!free) {
      setError(`@${u} уже занят`);
      return;
    }
    setExtras((prev) => [...prev, u]);
    setNewUser('');
  }

  async function claim() {
    setBonusBusy(true);
    setError('');
    try {
      const balance = await claimBonus();
      const updated = { ...draft, buddy_balance: balance };
      setDraft(updated);
      onProfileChange(updated);
      onToast('+250 buddy на баланс');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBonusBusy(false);
    }
  }

  function changeTheme(id: string) {
    applyTheme(id);
    void patch({ theme: id }, 'theme');
  }

  function changeProject() {
    if (!window.confirm('Отключить текущий Supabase и ввести другой проект? Аккаунт останется в базе.')) return;
    clearConfig();
    resetSupabase();
    window.location.reload();
  }

  const avatarPreview = publicMediaUrl(draft.avatar_url);
  const giftCount = useMemo(() => gifts?.length ?? 0, [gifts]);

  function go(next: Section) {
    setSection(next);
    setMobileDetail(true);
    setError('');
  }

  return (
    <div className="tg-settings">
      <div className={`tg-shell${mobileDetail ? ' detail-open' : ''}`}>
        <aside className="tg-nav">
          <div className="tg-nav-head">
            <h2>Настройки</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть">
              <IconClose size={18} />
            </button>
          </div>

          <button type="button" className="tg-nav-me" onClick={() => go('profile')}>
            <Avatar profile={draft} size={56} />
            <span className="tg-nav-me-text">
              <b>{draft.display_name}</b>
              <i>@{draft.username}</i>
            </span>
            <IconChevronRight size={18} />
          </button>

          <nav className="tg-nav-list">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`tg-nav-item${section === id ? ' active' : ''}`}
                onClick={() => go(id)}
              >
                <span className="tg-nav-icon">
                  <Icon size={19} />
                </span>
                <span className="tg-nav-label">{label}</span>
                {id === 'gifts' && draft.buddy_balance > 0 ? (
                  <span className="tg-nav-badge">{fmtBuddy(draft.buddy_balance)}</span>
                ) : (
                  <IconChevronRight size={17} />
                )}
              </button>
            ))}
          </nav>

          <div className="tg-nav-foot">BuddyGram · профиль как в Telegram</div>
        </aside>

        <section className="tg-body">
          <header className="tg-body-head">
            <button
              type="button"
              className="icon-btn tg-back"
              onClick={() => setMobileDetail(false)}
              aria-label="Назад"
            >
              <IconBack size={20} />
            </button>
            <h3>{TITLES[section]}</h3>
            <button type="button" className="icon-btn tg-close-desktop" onClick={onClose} aria-label="Закрыть">
              <IconClose size={18} />
            </button>
          </header>

          <div className="tg-body-scroll">
            {error ? <div className="alert alert-error tg-alert">{error}</div> : null}

            {section === 'profile' ? (
              <>
                <div className="tg-preview">
                  <ProfileBanner profile={draft} />
                  <div className="tg-preview-ava">
                    <Avatar profile={draft} size={96} />
                    <button
                      type="button"
                      className="tg-ava-edit"
                      onClick={() => avatarInput.current?.click()}
                      aria-label="Сменить аватар"
                    >
                      <IconCamera size={16} />
                    </button>
                  </div>
                  <div className="tg-preview-meta">
                    <b>{draft.display_name}</b>
                    <span>@{draft.username}</span>
                  </div>
                  <div className="tg-preview-actions">
                    <button type="button" className="tg-mini-btn" onClick={() => avatarInput.current?.click()}>
                      <IconImage size={16} /> Фото
                    </button>
                    <button type="button" className="tg-mini-btn" onClick={() => bannerInput.current?.click()}>
                      <IconImage size={16} /> Баннер
                    </button>
                    {avatarPreview ? (
                      <button
                        type="button"
                        className="tg-mini-btn ghost"
                        onClick={() => void patch({ avatar_url: null })}
                      >
                        <IconTrash size={15} /> Убрать фото
                      </button>
                    ) : null}
                    {draft.banner_url ? (
                      <button
                        type="button"
                        className="tg-mini-btn ghost"
                        onClick={() => void patch({ banner_url: null })}
                      >
                        <IconTrash size={15} /> Убрать баннер
                      </button>
                    ) : null}
                  </div>
                </div>

                <input
                  ref={avatarInput}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    void onImage(e.target.files?.[0], 'avatar');
                    e.target.value = '';
                  }}
                />
                <input
                  ref={bannerInput}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    void onImage(e.target.files?.[0], 'banner');
                    e.target.value = '';
                  }}
                />

                <div className="tg-card">
                  <label className="tg-field">
                    <span>Имя</span>
                    <input
                      value={name}
                      maxLength={40}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Как тебя звать"
                    />
                  </label>
                  <label className="tg-field">
                    <span>О себе</span>
                    <textarea
                      value={bio}
                      maxLength={140}
                      rows={2}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Пара слов о тебе"
                    />
                  </label>
                  <div className="tg-field-counter">{bio.length}/140</div>
                </div>

                <div className="tg-card">
                  <div className="tg-card-title">
                    <IconAt size={17} />
                    <span>Юзернеймы</span>
                    <i>{extras.length + 1}/12</i>
                  </div>
                  <p className="tg-hint">Главный — тот, под которым ты входишь. Дополнительные видны в профиле.</p>

                  <div className="tg-username main">
                    <span className="tg-username-tag">главный</span>
                    <b>@{draft.username}</b>
                  </div>

                  {extras.map((u) => (
                    <div className="tg-username" key={u}>
                      <b>@{u}</b>
                      <button
                        type="button"
                        className="icon-btn tiny"
                        onClick={() => setExtras((prev) => prev.filter((x) => x !== u))}
                        aria-label={`Убрать ${u}`}
                      >
                        <IconTrash size={15} />
                      </button>
                    </div>
                  ))}

                  {extras.length < 11 ? (
                    <div className="tg-add-user">
                      <span>@</span>
                      <input
                        value={newUser}
                        onChange={(e) => setNewUser(e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void addUsername();
                        }}
                        placeholder="новый юзернейм"
                        maxLength={20}
                      />
                      <button
                        type="button"
                        className="tg-add-btn"
                        onClick={() => void addUsername()}
                        disabled={!newUser.trim() || busy === 'check'}
                      >
                        <IconPlus size={17} />
                      </button>
                    </div>
                  ) : (
                    <p className="tg-hint">Лимит 11 дополнительных — как в Telegram.</p>
                  )}
                </div>

                <button type="button" className="tg-save" onClick={() => void saveProfile()} disabled={busy === 'profile'}>
                  {busy === 'profile' ? 'Сохраняю…' : savedFlash ? 'Сохранено' : 'Сохранить'}
                  {savedFlash ? <IconCheck size={17} /> : null}
                </button>
              </>
            ) : null}

            {section === 'appearance' ? (
              <>
                <div className="tg-card">
                  <div className="tg-card-title">
                    <IconImage size={17} />
                    <span>Баннер профиля</span>
                  </div>
                  <p className="tg-hint">Готовый градиент или своя картинка — кнопка «Баннер» в профиле.</p>
                  <div className="tg-banner-grid">
                    {BANNERS.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className={`tg-banner-item${draft.banner_id === b.id ? ' active' : ''}`}
                        onClick={() => void patch({ banner_id: b.id, banner_url: null })}
                      >
                        <BannerSwatch id={b.id} active={draft.banner_id === b.id} />
                        <span>{b.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tg-card">
                  <div className="tg-card-title">
                    <IconSparkle size={17} />
                    <span>Рамка аватара</span>
                  </div>
                  <div className="tg-frame-grid">
                    {FRAMES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`tg-frame-item${draft.frame_id === f.id ? ' active' : ''}`}
                        onClick={() => void patch({ frame_id: f.id })}
                      >
                        <span className={`frame-preview ${frameClass(f.id)}`}>
                          {avatarPreview ? (
                            <img src={avatarPreview} alt="" />
                          ) : (
                            <Avatar profile={{ ...draft, frame_id: 'none' }} size={42} framed={false} />
                          )}
                        </span>
                        <span>{f.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tg-card">
                  <div className="tg-card-title">
                    <IconPalette size={17} />
                    <span>Рамка баннера</span>
                  </div>
                  <div className="tg-frame-grid">
                    {FRAMES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`tg-frame-item${draft.banner_frame === f.id ? ' active' : ''}`}
                        onClick={() => void patch({ banner_frame: f.id })}
                      >
                        <span className={`frame-preview wide ${frameClass(f.id)}`}>
                          <span className={`frame-fill ${bannerClass(draft.banner_id)}`} />
                        </span>
                        <span>{f.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            {section === 'gifts' ? (
              <>
                <div className="buddy-card">
                  <div className="buddy-card-info">
                    <span className="buddy-coin">
                      <IconCoin size={22} />
                    </span>
                    <div>
                      <div className="buddy-balance">{fmtBuddy(draft.buddy_balance)}</div>
                      <div className="buddy-label">buddy на балансе</div>
                    </div>
                  </div>
                  <button type="button" className="buddy-claim" onClick={() => void claim()} disabled={bonusBusy}>
                    {bonusBusy ? '…' : '+250'}
                  </button>
                </div>
                <p className="tg-hint center">Бонус доступен раз в 12 часов. Подарки отправляются из чата — кнопка 🎁 в шапке.</p>

                <div className="tg-card">
                  <div className="tg-card-title">
                    <IconGift size={17} />
                    <span>Мои подарки</span>
                    <i>{giftCount}</i>
                  </div>
                  {gifts === null ? (
                    <div className="tg-skel-row">
                      {[0, 1, 2].map((i) => (
                        <div className="tg-skel" key={i} />
                      ))}
                    </div>
                  ) : gifts.length === 0 ? (
                    <div className="tg-empty-gifts">
                      <GiftView id="bear" size={72} />
                      <b>Пока ни одного подарка</b>
                      <span>Попроси друга зайти в чат и нажать 🎁</span>
                    </div>
                  ) : (
                    <div className="tg-gift-grid">
                      {gifts.map((g) => {
                        const def = giftById(g.gift_id);
                        const from = senders[g.sender_id];
                        return (
                          <button
                            type="button"
                            className="tg-gift-cell"
                            key={g.id}
                            title={def?.name}
                            onClick={() => setActiveGift(g)}
                          >
                            <GiftView id={g.gift_id ?? 'heart'} size={54} />
                            <b>{def?.name ?? 'Подарок'}</b>
                            <span>{from ? `@${from.username}` : '—'}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="tg-card">
                  <div className="tg-card-title">
                    <IconSparkle size={17} />
                    <span>Каталог</span>
                  </div>
                  <div className="tg-catalog-grid">
                    {GIFTS.map((g) => (
                      <div className="tg-catalog-cell" key={g.id} style={{ ['--rar' as string]: RARITY_GRADIENT[g.rarity] }}>
                        <GiftView id={g.id} size={56} />
                        <b>{g.name}</b>
                        <span className="tg-catalog-price">
                          <IconCoin size={12} /> {fmtBuddy(g.price)}
                        </span>
                        <i>{RARITY_LABEL[g.rarity]}</i>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="tg-card">
                  <div className="tg-card-title">
                    <IconSparkle size={17} />
                    <span>Коллекционные</span>
                    <i>{NFT_GIFTS.length}</i>
                  </div>
                  <div className="tg-catalog-grid">
                    {NFT_GIFTS.map((g) => (
                      <div
                        className="tg-catalog-cell nft"
                        key={g.id}
                        style={{ ['--rar' as string]: RARITY_GRADIENT[g.rarity] }}
                      >
                        <GiftView id={g.id} size={56} />
                        <b>
                          {g.name}
                          <em className="gift-nft-badge">NFT</em>
                        </b>
                        <span className="tg-catalog-price">
                          <IconCoin size={12} /> {fmtBuddy(g.price)}
                        </span>
                        <i>{RARITY_LABEL[g.rarity]}</i>
                      </div>
                    ))}
                  </div>
                  <p className="tg-hint">Базовые модели — улучшения появятся позже.</p>
                </div>
              </>
            ) : null}

            {section === 'themes' ? (
              <>
                <p className="tg-hint">Тема применяется сразу и сохраняется в профиле — на всех устройствах будет одинаково.</p>
                <div className="tg-theme-grid">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`tg-theme-card${draft.theme === t.id ? ' active' : ''}`}
                      onClick={() => changeTheme(t.id)}
                    >
                      <span
                        className="tg-theme-preview"
                        style={{
                          background: `linear-gradient(150deg, ${t.swatch[0]} 0%, ${t.swatch[0]} 46%, ${t.swatch[1]}22 100%)`,
                        }}
                      >
                        <i style={{ background: t.swatch[1] }} />
                        <i style={{ background: t.swatch[2] }} />
                        <span className="tg-theme-bubble in" />
                        <span className="tg-theme-bubble out" style={{ background: t.swatch[1] }} />
                      </span>
                      <b>{t.name}</b>
                      <span className="tg-theme-tagline">{t.tagline}</span>
                      {draft.theme === t.id ? (
                        <span className="tg-theme-check">
                          <IconCheck size={14} />
                        </span>
                      ) : null}
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            {section === 'account' ? (
              <>
                <div className="tg-card">
                  <div className="tg-account-row">
                    <Avatar profile={draft} size={52} />
                    <div>
                      <b>{draft.display_name}</b>
                      <span>@{draft.username}</span>
                    </div>
                  </div>
                  <div className="tg-account-line">
                    <span>Главный юзернейм</span>
                    <b>@{draft.username}</b>
                  </div>
                  <div className="tg-account-line">
                    <span>Дополнительные</span>
                    <b>{extras.length ? extras.map((u) => `@${u}`).join(', ') : 'нет'}</b>
                  </div>
                  <div className="tg-account-line">
                    <span>Баланс</span>
                    <b>{fmtBuddy(draft.buddy_balance)} buddy</b>
                  </div>
                </div>

                {admin ? (
                  <button type="button" className="tg-row admin-entry" onClick={() => setAdminOpen(true)}>
                    <IconSparkle size={19} />
                    <span>Админ-панель</span>
                    <IconChevronRight size={18} />
                  </button>
                ) : null}

                <button type="button" className="tg-row danger" onClick={() => void signOut()}>
                  <IconLogout size={19} />
                  <span>Выйти из аккаунта</span>
                </button>

                {!isEnvConfig() ? (
                  <button type="button" className="tg-row danger" onClick={changeProject}>
                    <IconTrash size={19} />
                    <span>Сменить проект Supabase</span>
                  </button>
                ) : null}

                <div className="tg-version">BuddyGram 2.0 · профиль, подарки, кружочки</div>
              </>
            ) : null}
          </div>
        </section>
      </div>

      {adminOpen ? (
        <Suspense fallback={null}>
          <AdminPanel onClose={() => setAdminOpen(false)} onToast={onToast} />
        </Suspense>
      ) : null}

      {activeGift ? (
        <Suspense fallback={null}>
          <GiftDetail
            message={activeGift}
            from={
              senders[activeGift.sender_id] ? `@${senders[activeGift.sender_id].username}` : null
            }
            to={draft.display_name}
            sellable
            onClose={() => setActiveGift(null)}
            onSold={(price) => {
              const updated = { ...draft, buddy_balance: draft.buddy_balance + price };
              setDraft(updated);
              onProfileChange(updated);
              setGifts((prev) => (prev ? prev.filter((x) => x.id !== activeGift.id) : prev));
              setActiveGift(null);
              onToast(`+${fmtBuddy(price)} buddy за подарок`);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
