import Avatar from './Avatar';
import CircleMessage from './CircleMessage';
import GiftMessage from './GiftMessage';
import VoicePlayer from './VoicePlayer';
import type { Message, Profile } from '../lib/types';
import { fmtTime } from '../lib/utils';
import { IconCheck, IconChecks } from './Icons';

type Props = {
  message: Message;
  mine: boolean;
  author?: Profile | null;
  myName: string;
  showAvatar: boolean;
  isLast: boolean;
  onGiftSold?: (price: number) => void;
};

export default function MessageBubble({
  message,
  mine,
  author,
  myName,
  showAvatar,
  isLast,
  onGiftSold,
}: Props) {
  const isCircle = message.kind === 'circle' && !!message.video_path;
  const peerName = author?.display_name || author?.username || 'Пользователь';

  // Подарок — сервисная карточка по центру чата, как в Telegram
  if (message.kind === 'gift') {
    return (
      <GiftMessage
        message={message}
        mine={mine}
        senderName={mine ? myName : peerName}
        recipientName={mine ? peerName : myName}
        onSold={onGiftSold}
      />
    );
  }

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
        <div className={`bubble${mine ? ' mine' : ''}${message.kind === 'voice' ? ' voice-bubble' : ''}`}>
          {message.kind === 'voice' && message.audio_path ? (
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
