import { useEffect, useRef, useState } from 'react';
import { extForMime, fmtDuration, pickAudioMime } from '../lib/utils';
import { IconClose, IconSend, IconTrash } from './Icons';

type Props = {
  onClose: () => void;
  onSend: (blob: Blob, durationMs: number, ext: string) => Promise<void>;
};

const MAX_MS = 120_000;

export default function Recorder({ onClose, onSend }: Props) {
  const [status, setStatus] = useState<'starting' | 'recording' | 'sending' | 'error'>('starting');
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);
  const timerRef = useRef<number | undefined>(undefined);
  const mimeRef = useRef('');
  const stoppingRef = useRef(false);

  useEffect(() => {
    let disposed = false;
    const mime = pickAudioMime();
    mimeRef.current = mime;

    (async () => {
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setError('Браузер не поддерживает запись. Попробуй Chrome, Safari или Firefox.');
        setStatus('error');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (disposed) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        recRef.current = rec;

        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };

        rec.onstop = async () => {
          window.clearInterval(timerRef.current);
          streamRef.current?.getTracks().forEach((t) => t.stop());
          if (cancelledRef.current) return;

          const type = mime || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type });
          if (blob.size < 1200) {
            onClose();
            return;
          }
          setStatus('sending');
          try {
            await onSend(blob, Date.now() - startedAtRef.current, extForMime(type));
            onClose();
          } catch (e) {
            setError((e as Error).message || 'Не удалось отправить');
            setStatus('error');
          }
        };

        rec.start(250);
        startedAtRef.current = Date.now();
        setStatus('recording');

        timerRef.current = window.setInterval(() => {
          const ms = Date.now() - startedAtRef.current;
          setElapsed(ms);
          if (ms >= MAX_MS && !stoppingRef.current) {
            stoppingRef.current = true;
            try {
              rec.stop();
            } catch {
              /* ignore */
            }
          }
        }, 120);
      } catch (e) {
        const name = (e as DOMException)?.name;
        setError(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'Нет доступа к микрофону. Разреши его в настройках браузера (нужен https или localhost).'
            : name === 'NotFoundError'
              ? 'Микрофон не найден.'
              : 'Не удалось начать запись.',
        );
        setStatus('error');
      }
    })();

    return () => {
      disposed = true;
      cancelledRef.current = true;
      window.clearInterval(timerRef.current);
      try {
        if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop();
      } catch {
        /* ignore */
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cancel() {
    cancelledRef.current = true;
    stoppingRef.current = true;
    try {
      recRef.current?.stop();
    } catch {
      /* ignore */
    }
    onClose();
  }

  function send() {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    try {
      recRef.current?.stop();
    } catch {
      onClose();
    }
  }

  if (status === 'error') {
    return (
      <div className="recorder error">
        <div className="rec-error">{error}</div>
        <button type="button" className="rec-btn ghost" onClick={onClose}>
          <IconClose size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="recorder">
      <button type="button" className="rec-btn danger" onClick={cancel} title="Отменить">
        <IconTrash size={18} />
      </button>

      <div className="rec-live">
        <span className="rec-dot" />
        <span className="rec-time">{fmtDuration(elapsed)}</span>
        <span className="rec-hint">
          {status === 'starting' ? 'Включаю микрофон…' : status === 'sending' ? 'Отправляю…' : 'Запись голосового'}
        </span>
      </div>

      <div className="rec-wave" aria-hidden>
        {Array.from({ length: 18 }).map((_, i) => (
          <i key={i} style={{ animationDelay: `${i * 0.07}s` }} />
        ))}
      </div>

      <button
        type="button"
        className="rec-btn primary"
        onClick={send}
        disabled={status !== 'recording'}
        title="Отправить"
      >
        <IconSend size={18} />
      </button>
    </div>
  );
}
