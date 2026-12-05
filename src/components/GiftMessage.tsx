import { useState } from 'react';
import { sellGift } from '../lib/api';
import GiftView from './GiftView';
import { RARITY_GRADIENT, RARITY_LABEL, fmtBuddy, giftById } from '../lib/gifts';
import type { Message } from '../lib/types';
import { fmtDay, fmtTime } from '../lib/utils';
import { IconClose, IconCoin } from './Icons';

type Props = {
  message: Message;
  mine: boolean;
  senderName: string;
  recipientName: string;
  onSold?: (price: number) => void;
};

/**
 * Подарок в переписке — сервисная карточка по центру чата, как в Telegram.
 * По нажатию открывается экран подарка: арт, название, редкость, от кого,
 * дата и цена. Получатель может продать подарок обратно в buddy.
 */
export default function GiftMessage({ message, mine, senderName, recipientName, onSold }: Props) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [selling, setSelling] = useState(false);
  const [error, setError] = useState('');
  const [soldAt, setSoldAt] = useState<string | null>(null);

  const gift = giftById(message.gift_id);
  const price = gift?.price ?? 0;
  const rarity = gift ? RARITY_GRADIENT[gift.rarity] : RARITY_GRADIENT.common;

  const sold = Boolean(message.gift_sold_at || soldAt);
  const canSell = !mine && !sold && price > 0;

  function openDetail() {
    setError('');
    setConfirming(false);
    setOpen(true);
  }

  async function sell() {
    if (selling) return;
    setSelling(true);
    setError('');
    try {
      const credited = await sellGift(message.id);
      setSoldAt(new Date().toISOString());
      setConfirming(false);
      onSold?.(credited);
    } catch (e) {
      setError((e as Error).message || 'Не удалось продать подарок');
    } finally {
      setSelling(false);
    }
  }

  return (
    <>
      <div className={`gift-msg${mine ? ' mine' : ''}`}>
        <div className="gift-msg-card" style={{ ['--rar' as string]: rarity }}>
          <button type="button" className="gift-msg-art" onClick={openDetail} aria-label="Открыть подарок">
            <GiftView id={message.gift_id ?? 'heart'} size={134} />
          </button>

          <div className="gift-msg-title">Подарок от {senderName}</div>

          {sold ? (
            <p className="gift-msg-desc">
              Подарок продан за{' '}
              <b className="gift-msg-price">{fmtBuddy(price)}&nbsp;buddy</b>
            </p>
          ) : (
            <p className="gift-msg-desc">
              {recipientName} может показать этот подарок на своей странице
              {price > 0 ? (
                <>
                  {' '}
                  или обменять его на{' '}
                  <b className="gift-msg-price">{fmtBuddy(price)}&nbsp;buddy</b>
                </>
              ) : null}
              .
            </p>
          )}

          <button type="button" className="gift-msg-btn" onClick={openDetail}>
            Посмотреть
          </button>
        </div>

        {message.body ? <div className="gift-msg-note">{message.body}</div> : null}
        <div className="gift-msg-time">{fmtTime(message.created_at)}</div>
      </div>

      {open ? (
        <div className="gift-detail-backdrop" onClick={() => setOpen(false)}>
          <div
            className="gift-detail"
            style={{ ['--rar' as string]: rarity }}
            onClick={(e) => e.stopPropagation()}
          >
            <header className="gift-detail-head">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setOpen(false)}
                aria-label="Закрыть"
              >
                <IconClose size={18} />
              </button>
              <span>Подарок</span>
              <span className="gift-detail-spacer" />
            </header>

            <div className="gift-detail-scroll">
              <div className="gift-detail-hero">
                <div className="gift-detail-halo" />
                <GiftView id={message.gift_id ?? 'heart'} size={190} />
              </div>

              <h2 className="gift-detail-name">{gift?.name ?? 'Подарок'}</h2>
              {gift ? <span className="gift-detail-rar">{RARITY_LABEL[gift.rarity]}</span> : null}

              <div className="gift-detail-list">
                <div className="gift-detail-row">
                  <span>От</span>
                  <b>{senderName}</b>
                </div>
                <div className="gift-detail-row">
                  <span>Кому</span>
                  <b>{recipientName}</b>
                </div>
                <div className="gift-detail-row">
                  <span>Дата</span>
                  <b>
                    {fmtDay(message.created_at)}, {fmtTime(message.created_at)}
                  </b>
                </div>
                <div className="gift-detail-row">
                  <span>Стоимость</span>
                  <b>
                    <IconCoin size={13} /> {fmtBuddy(price)} buddy
                  </b>
                </div>
              </div>

              {message.body ? <div className="gift-detail-note">«{message.body}»</div> : null}

              {sold ? (
                <div className="gift-detail-banner ok">
                  {mine ? (
                    'Подарок продан получателем'
                  ) : (
                    <>
                      Подарок продан · <b>+{fmtBuddy(price)} buddy</b>
                    </>
                  )}
                </div>
              ) : mine ? (
                <div className="gift-detail-banner">
                  Вы отправили этот подарок — продать его может только получатель.
                </div>
              ) : null}

              {error ? <div className="alert alert-error">{error}</div> : null}
            </div>

            {canSell ? (
              <footer className="gift-detail-foot">
                {confirming ? (
                  <div className="gift-sell-confirm">
                    <span>Продать за {fmtBuddy(price)} buddy?</span>
                    <div className="gift-sell-actions">
                      <button
                        type="button"
                        className="gift-sell ghost"
                        onClick={() => setConfirming(false)}
                        disabled={selling}
                      >
                        Отмена
                      </button>
                      <button type="button" className="gift-sell" onClick={() => void sell()} disabled={selling}>
                        {selling ? 'Продаю…' : `Да, за ${fmtBuddy(price)}`}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="gift-sell" onClick={() => setConfirming(true)}>
                    <IconCoin size={16} /> Продать за {fmtBuddy(price)} buddy
                  </button>
                )}
              </footer>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
