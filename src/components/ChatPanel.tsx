import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Avatar from './Avatar';
import MessageBubble from './MessageBubble';
import Recorder from './Recorder';
import type { Message, Profile } from '../lib/types';
import { fmtDay, sameDay } from '../lib/utils';
import { IconBack, IconMic, IconSend } from './Icons';

type Props = {
  me: string;
  peerId: string;
  peer?: Profile | null;
  messages: Message[];
  online: boolean;
  typing: boolean;
  onSendText: (text: string) => Promise<void>;
  onSendVoice: (blob: Blob, durationMs: number, ext: string) => Promise<void>;
  onBack: () => void;
  onTyping: () => void;
};

export default function ChatPanel({
  me,
  peerId,
  peer,
  messages,
  online,
  typing,
  onSendText,
  onSendVoice,
  onBack,
  onTyping,
}: Props) {
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [sendError, setSendError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);

  useEffect(() => {
    setDraft('');
    setRecording(false);
    setSendError('');
    stickRef.current = true;
    if (taRef.current) taRef.current.style.height = 'auto';
  }, [peerId]);

  const scrollToBottom = (smooth = false) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  };

  useLayoutEffect(() => {
    if (stickRef.current) scrollToBottom();
  }, [messages.length, peerId]);

  useEffect(() => {
    if (typing) scrollToBottom(true);
  }, [typing]);

  function autoGrow(el: HTMLTextAreaElement) {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }

  async function send() {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    setSendError('');
    stickRef.current = true;
    if (taRef.current) taRef.current.style.height = 'auto';
    try {
      await onSendText(text);
    } catch (e) {
      setDraft(text);
      setSendError((e as Error).message || 'Сообщение не отправилось');
    }
  }

  const sub = typing ? 'печатает…' : online ? 'в сети' : peer ? `@${peer.username}` : '';

  return (
    <section className="chat">
      <header className="chat-header">
        <button type="button" className="icon-btn back" onClick={onBack} aria-label="Назад">
          <IconBack size={20} />
        </button>

        <Avatar profile={peer} size={40} online={online} />

        <div className="chat-header-info">
          <div className="chat-title">{peer?.display_name ?? 'Пользователь'}</div>
          <div className={`chat-sub${typing ? ' typing' : ''}`}>{sub}</div>
        </div>
      </header>

      <div
        className="messages"
        ref={listRef}
        onScroll={() => {
          const el = listRef.current;
          if (!el) return;
          stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
        }}
      >
        {messages.length === 0 ? (
          <div className="thread-empty">
            <Avatar profile={peer} size={76} />
            <h3>{peer?.display_name ?? 'Новый чат'}</h3>
            <p>Ни одного сообщения. Скажи привет — или запиши голосовое.</p>
          </div>
        ) : (
          <div className="thread">
            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const next = messages[i + 1];
              const mine = m.sender_id === me;
              const newDay = !prev || !sameDay(prev.created_at, m.created_at);
              const grouped =
                !!prev &&
                !newDay &&
                prev.sender_id === m.sender_id &&
                new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60_000;
              const showAvatar =
                !mine && (!next || next.sender_id !== m.sender_id || !sameDay(next.created_at, m.created_at));
              const isLast = !next || next.sender_id !== m.sender_id || !sameDay(next.created_at, m.created_at);

              return (
                <Fragment key={m.id}>
                  {newDay ? (
                    <div className="day-sep">
                      <span>{fmtDay(m.created_at)}</span>
                    </div>
                  ) : null}
                  <MessageBubble
                    message={m}
                    mine={mine}
                    author={peer}
                    showAvatar={showAvatar}
                    isLast={isLast}
                  />
                </Fragment>
              );
            })}
          </div>
        )}

        {typing ? (
          <div className="typing-row">
            <div className="typing-bubble">
              <i />
              <i />
              <i />
            </div>
          </div>
        ) : null}
      </div>

      {sendError ? <div className="composer-error">{sendError}</div> : null}

      {recording ? (
        <Recorder
          onClose={() => setRecording(false)}
          onSend={async (blob, ms, ext) => {
            stickRef.current = true;
            await onSendVoice(blob, ms, ext);
          }}
        />
      ) : (
        <div className="composer">
          <div className="composer-inner">
            <textarea
              ref={taRef}
              className="composer-input"
              rows={1}
              placeholder="Сообщение…"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                autoGrow(e.currentTarget);
                onTyping();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void send();
                }
              }}
            />

            {draft.trim() ? (
              <button type="button" className="composer-btn send" onClick={() => void send()} aria-label="Отправить">
                <IconSend size={19} />
              </button>
            ) : (
              <button
                type="button"
                className="composer-btn"
                onClick={() => setRecording(true)}
                aria-label="Голосовое сообщение"
              >
                <IconMic size={20} />
              </button>
            )}
          </div>
          <div className="composer-hint">Enter — отправить · Shift+Enter — новая строка</div>
        </div>
      )}
    </section>
  );
}
