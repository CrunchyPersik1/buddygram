import { useEffect, useState } from 'react';
import { fetchGifts } from '../lib/api';
import { giftById } from '../lib/gifts';
import type { Message, Profile } from '../lib/types';
import Avatar from './Avatar';
import GiftView from './GiftView';
import ProfileBanner from './ProfileBanner';
import { IconAt, IconClose, IconGift, IconSend } from './Icons';

type Props = {
  profile: Profile;
  online: boolean;
  onClose: () => void;
  onMessage: () => void;
  onGift: () => void;
};

export default function ProfileCard({ profile, online, onClose, onMessage, onGift }: Props) {
  const [gifts, setGifts] = useState<Message[] | null>(null);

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

  return (
    <div className="profile-modal" onClick={onClose}>
      <div className="profile-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="profile-close icon-btn" onClick={onClose} aria-label="Закрыть">
          <IconClose size={18} />
        </button>

        <ProfileBanner profile={profile} className="profile-banner" />

        <div className="profile-body">
          <div className="profile-ava">
            <Avatar profile={profile} size={104} />
          </div>

          <h2 className="profile-name">{profile.display_name}</h2>
          <div className="profile-status">
            {online ? <span className="online-dot" /> : null}
            {online ? 'в сети' : 'был(а) недавно'}
          </div>

          {profile.bio ? <p className="profile-bio">{profile.bio}</p> : null}

          <div className="profile-users">
            {usernames.map((u, i) => (
              <span className={`profile-user${i === 0 ? ' main' : ''}`} key={u}>
                <IconAt size={13} /> {u}
              </span>
            ))}
          </div>

          <div className="profile-gifts">
            <div className="profile-gifts-head">
              <IconGift size={16} />
              <span>Подарки</span>
              <i>{gifts?.length ?? 0}</i>
            </div>
            {gifts === null ? (
              <div className="profile-gifts-empty">Загружаю…</div>
            ) : gifts.length === 0 ? (
              <div className="profile-gifts-empty">Пока пусто — стань первым</div>
            ) : (
              <div className="profile-gifts-row">
                {gifts.slice(0, 12).map((g) => (
                  <div className="profile-gift" key={g.id} title={giftById(g.gift_id)?.name}>
                    <GiftView id={g.gift_id ?? 'heart'} size={48} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="profile-actions">
            <button type="button" className="btn btn-primary" onClick={onMessage}>
              <IconSend size={17} /> Написать
            </button>
            <button type="button" className="btn btn-ghost" onClick={onGift}>
              <IconGift size={17} /> Подарить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
