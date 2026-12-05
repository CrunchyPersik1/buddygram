import { lazy, Suspense, useEffect, useState } from 'react';
import { fetchGifts } from '../lib/api';
import { RARITY_GRADIENT, RARITY_LABEL, giftById } from '../lib/gifts';
import type { Message, Profile } from '../lib/types';
import Avatar from './Avatar';
import GiftView from './GiftView';
import ProfileBanner from './ProfileBanner';
import { IconAt, IconBack, IconChevronRight, IconGift, IconSend, IconUser } from './Icons';

const GiftDetail = lazy(() => import('./GiftDetail'));

type Props = {
  profile: Profile;
  online: boolean;
  onClose: () => void;
  onMessage: () => void;
  onGift: () => void;
};

/**
 * Профиль как в Telegram: обложка с рамкой, аватар, имя, статус, юзернеймы,
 * кнопки действий и блок подарков. Подарки открываются отдельной страницей
 * сеткой, по нажатию — экран подарка.
 */
export default function ProfileCard({ profile, online, onClose, onMessage, onGift }: Props) {
  const [gifts, setGifts] = useState<Message[] | null>(null);
  const [giftsOpen, setGiftsOpen] = useState(false);
  const [activeGift, setActiveGift] = useState<Message | null>(null);

  useEffect(() => {
    let alive = true;
    fetchGifts(profile.id)
      .then((list) => {
        if (alive) setGifts(list);
      })
      .catch(() => {
        if (alive) setGifts([]);
      });
    return () => {
      alive = false;
    };
  }, [profile.id]);

  const usernames = [profile.username, ...(profile.extra_usernames ?? [])];
  const list = gifts ?? [];

  return (
    <div className="profile-modal" onClick={onClose}>
      <div className={`profile-page${giftsOpen ? ' gifts-open' : ''}`} onClick={(e) => e.stopPropagation()}>
        {giftsOpen ? (
          <>
            <header className="profile-topbar">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setGiftsOpen(false)}
                aria-label="Назад"
              >
                <IconBack size={20} />
              </button>
              <span className="profile-topbar-title">Подарки</span>
              <span className="profile-topbar-count">{list.length}</span>
            </header>

            <div className="profile-scroll">
              {gifts === null ? (
                <div className="pg-empty">Загружаю…</div>
              ) : list.length === 0 ? (
                <div className="pg-empty">
                  <div className="pg-empty-art">
                    <IconGift size={34} />
                  </div>
                  <b>Подарков пока нет</b>
                  <span>Подари что-нибудь — и он появится здесь.</span>
                  <button type="button" className="btn btn-primary" onClick={onGift}>
                    <IconGift size={16} /> Подарить
                  </button>
                </div>
              ) : (
                <div className="pg-grid">
                  {list.map((g) => {
                    const def = giftById(g.gift_id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        className="pg-tile"
                        style={
                          def ? { ['--rar' as string]: RARITY_GRADIENT[def.rarity] } : undefined
                        }
                        onClick={() => setActiveGift(g)}
                      >
                        <span className="pg-tile-art">
                          <GiftView id={g.gift_id ?? 'heart'} size={72} />
                        </span>
                        <b>{def?.name ?? 'Подарок'}</b>
                        <i>{def ? RARITY_LABEL[def.rarity] : ''}</i>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <header className="profile-topbar">
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть">
                <IconBack size={20} />
              </button>
              <span className="profile-topbar-title">Профиль</span>
              <span className="profile-topbar-spacer" />
            </header>

            <div className="profile-scroll">
              <div className="profile-cover">
                <ProfileBanner profile={profile} />
              </div>

              <div className="profile-head">
                <div className="profile-ava">
                  <Avatar profile={profile} size={104} />
                </div>
                <h1 className="profile-name">{profile.display_name}</h1>
                <div className={`profile-status${online ? ' on' : ''}`}>
                  {online ? 'в сети' : 'был(а) недавно'}
                </div>
                <div className="profile-username">@{profile.username}</div>
              </div>

              <div className="profile-actions">
                <button type="button" className="profile-action primary" onClick={onMessage}>
                  <IconSend size={17} />
                  <span>Написать</span>
                </button>
                <button type="button" className="profile-action" onClick={onGift}>
                  <IconGift size={17} />
                  <span>Подарить</span>
                </button>
              </div>

              <div className="profile-info">
                <div className="profile-row">
                  <span className="profile-row-icon">
                    <IconUser size={18} />
                  </span>
                  <span className="profile-row-text">
                    <i>О себе</i>
                    <b>{profile.bio || 'Не указано'}</b>
                  </span>
                </div>
                <div className="profile-row">
                  <span className="profile-row-icon">
                    <IconAt size={18} />
                  </span>
                  <span className="profile-row-text">
                    <i>Имя пользователя</i>
                    <b>{usernames.map((u) => `@${u}`).join(', ')}</b>
                  </span>
                </div>
              </div>

              <button type="button" className="profile-gifts-card" onClick={() => setGiftsOpen(true)}>
                <span className="profile-gifts-icon">
                  <IconGift size={18} />
                </span>
                <span className="profile-gifts-text">
                  <b>Подарки</b>
                  <i>{gifts === null ? '…' : `${list.length} шт.`}</i>
                </span>
                <IconChevronRight size={18} />
              </button>

              {list.length > 0 ? (
                <div className="profile-gifts-preview">
                  {list.slice(0, 4).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className="profile-gift-mini"
                      onClick={() => setActiveGift(g)}
                      title={giftById(g.gift_id)?.name}
                    >
                      <GiftView id={g.gift_id ?? 'heart'} size={54} />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </>
        )}

        {activeGift ? (
          <Suspense fallback={null}>
            <GiftDetail
              message={activeGift}
              to={profile.display_name}
              onClose={() => setActiveGift(null)}
            />
          </Suspense>
        ) : null}
      </div>
    </div>
  );
}
