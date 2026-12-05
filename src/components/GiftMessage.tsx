import { useState } from 'react';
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
};

/**
 * Подарок в переписке — сервисная карточка по центру чата, как в Telegram.
 * В тексте всегда стоит настоящая цена из каталога (та, за которую подарок
 * купили), а не выдуманное «обменное» значение.
 */
export default function GiftMessage({ message, mine, senderName, recipientName }: Props) {
  const [open, setOpen] = useState(false);
  const gift = giftById(message.gift_id);
  const price = gift?.price ?? 0;
  const rarity = gift ? RARITY_GRADIENT[gift.rarity] : RARITY_GRADIENT.common;

  return (
    <>
      <div className={`gift-msg${mine ? ' mine' : ''}`}>
        <div className="gift-msg-card" style={{ ['--rar' as string]: rarity }}>
          <div className="gift-msg-art">
            <GiftView id={message.gift_id ?? 'heart'} size={134} />
          </div>

          <div className="gift-msg-title">Подарок от {senderName}</div>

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

          <button type="button" className="gift-msg-btn" onClick={() => setOpen(true)}>
            Посмотреть
          </button>
        </div>

        {message.body ? <div className="gift-msg-note">{message.body}</div> : null}
        <div className="gift-msg-time">{fmtTime(message.created_at)}</div>
      </div>

      {open ? (
        <div className="gift-view-modal" onClick={() => setOpen(false)}>
          <div
            className="gift-view-card"
            style={{ ['--rar' as string]: rarity }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="icon-btn gift-view-close"
              onClick={() => setOpen(false)}
              aria-label="Закрыть"
            >
              <IconClose size={18} />
            </button>

            <div className="gift-view-art">
              <div className="gift-view-glow" />
              <GiftView id={message.gift_id ?? 'heart'} size={196} />
            </div>

            <b className="gift-view-name">{gift?.name ?? 'Подарок'}</b>
            {gift ? <span className="gift-view-rar">{RARITY_LABEL[gift.rarity]}</span> : null}
            {price > 0 ? (
              <span className="gift-view-price">
                <IconCoin size={14} /> {fmtBuddy(price)} buddy
              </span>
            ) : null}

            {message.body ? <p className="gift-view-note">«{message.body}»</p> : null}

            <div className="gift-view-foot">
              <span>
                {senderName} → {recipientName}
              </span>
              <span>
                {fmtDay(message.created_at)}, {fmtTime(message.created_at)}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
