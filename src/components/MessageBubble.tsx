import Avatar from './Avatar';
import VoicePlayer from './VoicePlayer';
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
  return (
    <div className={`msg-row${mine ? ' mine' : ''}${showAvatar ? ' with-avatar' : ''}${isLast ? ' last' : ''}`}>
      {!mine ? (
        <div className="msg-avatar-slot">
          {showAvatar ? <Avatar profile={author} size={30} /> : null}
        </div>
      ) : null}

      <div className={`bubble${mine ? ' mine' : ''}${message.kind === 'voice' ? ' voice-bubble' : ''}`}>
        {message.kind === 'voice' && message.audio_path ? (
          <VoicePlayer path={message.audio_path} durationMs={message.duration_ms} mine={mine} />
        ) : (
          <div className="bubble-text">{message.body}</div>
        )}

        <div className="bubble-meta">
          <span>{fmtTime(message.created_at)}</span>
          {mine ? (
            <span className={`ticks${message.read_at ? ' read' : ''}`}>
              {message.read_at ? <IconChecks size={15} /> : <IconCheck size={15} />}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
