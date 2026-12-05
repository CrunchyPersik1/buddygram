import { lazy, Suspense, useState } from 'react';
import GiftView from './GiftView';
import { RARITY_GRADIENT, fmtBuddy, giftById } from '../lib/gifts';
import type { Message } from '../lib/types';
import { fmtTime } from '../lib/utils';

const GiftDetail = lazy(() => import('./GiftDetail'));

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
  const [soldAt, setSoldAt] = useState<string | null>(null);

  const gift = giftById(message.gift_id);
  const price = gift?.price ?? 0;
  const rarity = gift ? RARITY_GRADIENT[gift.rarity] : RARITY_GRADIENT.common;

  const sold = Boolean(message.gift_sold_at || soldAt);

  return (
    <>
      <div className={`gift-msg${mine ? ' mine' : ''}`}>
        <div className="gift-msg-card" style={{ ['--rar' as string]: rarity }}>
          <button type="button" className="gift-msg-art" onClick={() => setOpen(true)} aria-label="Открыть подарок">
            <GiftView id={message.gift_id ?? 'heart'} size={134} />
          </button>

          <div className="gift-msg-title">Подарок от {senderName}</div>

          {sold ? (
            <p className="gift-msg-desc">
              Подарок продан за <b className="gift-msg-price">{fmtBuddy(price)}&nbsp;buddy</b>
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

          <button type="button" className="gift-msg-btn" onClick={() => setOpen(true)}>
            Посмотреть
          </button>
        </div>

        {message.body ? <div className="gift-msg-note">{message.body}</div> : null}
        <div className="gift-msg-time">{fmtTime(message.created_at)}</div>
      </div>

      {open ? (
        <Suspense fallback={null}>
          <GiftDetail
            message={message}
            from={senderName}
            to={recipientName}
            senderView={mine}
            sellable={!mine}
            onClose={() => setOpen(false)}
            onSold={(credited) => {
              setSoldAt(new Date().toISOString());
              onSold?.(credited);
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
