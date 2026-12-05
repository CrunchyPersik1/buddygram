import { useMemo, useState } from 'react';
import { sendGift } from '../lib/api';
import {
  GIFTS,
  NFT_GIFTS,
  RARITY_GRADIENT,
  RARITY_LABEL,
  fmtBuddy,
  giftById,
  type GiftKind,
} from '../lib/gifts';
import type { Message, Profile } from '../lib/types';
import GiftView from './GiftView';
import { IconClose, IconCoin, IconGift, IconSend } from './Icons';

type Props = {
  peer: Profile;
  balance: number;
  onClose: () => void;
  onSent: (message: Message) => void;
  onToast: (message: string) => void;
};

export default function GiftPicker({ peer, balance, onClose, onSent, onToast }: Props) {
  const [tab, setTab] = useState<GiftKind>('regular');
  const [selected, setSelected] = useState<string>('heart');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [burst, setBurst] = useState<string | null>(null);

  const list = tab === 'nft' ? NFT_GIFTS : GIFTS;
  const gift = useMemo(() => giftById(selected) ?? list[0], [selected, list]);
  const affordable = balance >= gift.price;

  function pickTab(next: GiftKind) {
    setTab(next);
    setSelected((next === 'nft' ? NFT_GIFTS : GIFTS)[0].id);
  }

  async function submit() {
    if (!affordable || sending) return;
    setSending(true);
    setError('');
    try {
      const message = await sendGift(peer.id, gift.id, note);
      setBurst(gift.id);
      onSent(message);
      window.setTimeout(() => {
        setBurst(null);
        onClose();
        onToast(`Подарок «${gift.name}» улетел`);
      }, 2100);
    } catch (e) {
      setError((e as Error).message || 'Не удалось отправить подарок');
      setSending(false);
    }
  }

  return (
    <div className="gift-modal" onClick={sending ? undefined : onClose}>
      <div className="gift-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="gift-head">
          <div>
            <h2>Подарок для {peer.display_name}</h2>
            <span className="gift-balance">
              <IconCoin size={14} /> {fmtBuddy(balance)} buddy
            </span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Закрыть" disabled={sending}>
            <IconClose size={18} />
          </button>
        </header>

        <div className="gift-tabs">
          <button
            type="button"
            className={tab === 'regular' ? 'active' : ''}
            onClick={() => pickTab('regular')}
          >
            Обычные
          </button>
          <button type="button" className={tab === 'nft' ? 'active' : ''} onClick={() => pickTab('nft')}>
            NFT
          </button>
        </div>

        <div className="gift-stage" style={{ ['--rar' as string]: RARITY_GRADIENT[gift.rarity] }}>
          <div className="gift-stage-glow" />
          <div className="gift-stage-art">
            <GiftView id={gift.id} size={156} />
          </div>
          <div className="gift-stage-meta">
            <b>
              {gift.name}
              {gift.kind === 'nft' ? <em className="gift-nft-badge">NFT</em> : null}
            </b>
            <span>{gift.hint}</span>
            <i>{RARITY_LABEL[gift.rarity]}</i>
          </div>
        </div>

        <div className="gift-strip">
          {list.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`gift-chip${selected === g.id ? ' active' : ''}${balance < g.price ? ' poor' : ''}`}
              onClick={() => setSelected(g.id)}
              style={{ ['--rar' as string]: RARITY_GRADIENT[g.rarity] }}
            >
              <GiftView id={g.id} size={46} />
              <span>{fmtBuddy(g.price)}</span>
            </button>
          ))}
        </div>

        <div className="gift-note">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={80}
            placeholder="Подпись к подарку (необязательно)"
          />
        </div>

        {error ? <div className="alert alert-error">{error}</div> : null}

        <button
          type="button"
          className="gift-send"
          onClick={() => void submit()}
          disabled={!affordable || sending}
        >
          {sending ? (
            'Отправляю…'
          ) : affordable ? (
            <>
              <IconGift size={18} /> Отправить за {fmtBuddy(gift.price)}
            </>
          ) : (
            <>Не хватает {fmtBuddy(gift.price - balance)} buddy</>
          )}
        </button>

        {!affordable ? (
          <p className="gift-hint">Пополни баланс в настройках → Подарки, кнопка «+250».</p>
        ) : null}

        {burst ? (
          <div className="gift-burst" aria-hidden>
            <div className="gift-burst-glow" />
            <div className="gift-burst-art">
              <GiftView id={burst} size={184} />
            </div>
            {Array.from({ length: 22 }).map((_, i) => (
              <span
                key={i}
                className="gift-confetti"
                style={{
                  ['--i' as string]: i,
                  ['--x' as string]: `${(i % 11) * 9 - 45}%`,
                  ['--d' as string]: `${(i % 7) * 0.07}s`,
                  background: `hsl(${(i * 29) % 360} 90% 62%)`,
                }}
              />
            ))}
            <div className="gift-burst-text">Подарок отправлен</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
