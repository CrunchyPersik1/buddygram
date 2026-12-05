import Avatar from './Avatar';
import CircleMessage from './CircleMessage';
import GiftView from './GiftView';
import VoicePlayer from './VoicePlayer';
import { RARITY_GRADIENT, RARITY_LABEL, giftById } from '../lib/gifts';
import type { Message, Profile } from '../lib/types';
import { fmtTime } from '../lib/utils';
import { IconCheck, IconChecks } from './Icons';

type Props = {
  message: Message;
  mine: boolean;
  author?: Profile | null;
  showAvatar: boolean;
  isLast: boolean;
};

export default function MessageBubble({ message, mine, author, showAvatar, isLast }: Props) {
  const isCircle = message.kind === 'circle' && !!message.video_path;
  const isGift = message.kind === 'gift';
  const gift = isGift ? giftById(message.gift_id) : null;

  const meta = (
    <div className="bubble-meta">
      <span>{fmtTime(message.created_at)}</span>
      {mine ? (
        <span className={`ticks${message.read_at ? ' read' : ''}`}>
          {message.read_at ? <IconChecks size={15} /> : <IconCheck size={15} />}
        </span>
      ) : null}
    </div>
  );

  return (
    <div className={`msg-row${mine ? ' mine' : ''}${showAvatar ? ' with-avatar' : ''}${isLast ? ' last' : ''}`}>
      {!mine ? (
        <div className="msg-avatar-slot">{showAvatar ? <Avatar profile={author} size={30} /> : null}</div>
      ) : null}

      {isCircle ? (
        <div className="circle-bubble">
          <CircleMessage path={message.video_path!} durationMs={message.duration_ms} mine={mine} />
          <div className="circle-bubble-meta">{meta}</div>
        </div>
      ) : (
        <div
          className={`bubble${mine ? ' mine' : ''}${message.kind === 'voice' ? ' voice-bubble' : ''}${isGift ? ' gift-bubble' : ''}`}
          style={isGift && gift ? { ['--rar' as string]: RARITY_GRADIENT[gift.rarity] } : undefined}
        >
          {isGift ? (
            <div className="gift-card">
              <div className="gift-card-art">
                <GiftView id={message.gift_id ?? 'heart'} size={92} />
              </div>
              <div className="gift-card-info">
                <span className="gift-card-label">Подарок</span>
                <b>{gift?.name ?? 'Подарок'}</b>
                <i>{gift ? RARITY_LABEL[gift.rarity] : ''}</i>
                {message.body ? <p>{message.body}</p> : null}
              </div>
            </div>
          ) : message.kind === 'voice' && message.audio_path ? (
            <VoicePlayer path={message.audio_path} durationMs={message.duration_ms} mine={mine} />
          ) : (
            <div className="bubble-text">{message.body}</div>
          )}

          {meta}
        </div>
      )}
    </div>
  );
}
