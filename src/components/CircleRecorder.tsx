import { useEffect, useRef, useState } from 'react';
import { extForVideo, fmtDuration, pickVideoMime } from '../lib/utils';
import { IconClose, IconSend, IconTrash } from './Icons';

type Props = {
  onClose: () => void;
  onSend: (blob: Blob, durationMs: number, ext: string) => Promise<void>;
};

const MAX_MS = 60_000;

export default function CircleRecorder({ onClose, onSend }: Props) {
  const [status, setStatus] = useState<'starting' | 'recording' | 'sending' | 'error'>('starting');
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const cancelledRef = useRef(false);
  const stoppingRef = useRef(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    let disposed = false;
    const mime = pickVideoMime();

    (async () => {
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setError('Браузер не умеет записывать видео. Попробуй Chrome или Safari.');
        setStatus('error');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 }, frameRate: { ideal: 24 } },
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (disposed) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }

        const rec = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1_100_000 }) : new MediaRecorder(stream);
        recRef.current = rec;

        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };

        rec.onstop = async () => {
          window.clearInterval(timerRef.current);
          streamRef.current?.getTracks().forEach((t) => t.stop());
          if (cancelledRef.current) return;

          const type = mime || 'video/webm';
          const blob = new Blob(chunksRef.current, { type });
          if (blob.size < 4000) {
            onClose();
            return;
          }
          setStatus('sending');
          try {
            await onSend(blob, Date.now() - startedAtRef.current, extForVideo(type));
            onClose();
          } catch (e) {
            setError((e as Error).message || 'Не удалось отправить кружочек');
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
        }, 100);
      } catch (e) {
        const name = (e as DOMException)?.name;
        setError(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'Нет доступа к камере. Разреши её в браузере (нужен https или localhost).'
            : name === 'NotFoundError'
              ? 'Камера не найдена — кружочек без неё не записать.'
              : 'Не удалось включить камеру.',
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

  const progress = Math.min(1, elapsed / MAX_MS);

  if (status === 'error') {
    return (
      <div className="circle-rec error">
        <div className="circle-rec-error">{error}</div>
        <button type="button" className="rec-btn ghost" onClick={onClose}>
          <IconClose size={18} />
        </button>
      </div>
    );
  }

  return (
    <div className="circle-rec">
      <div className="circle-rec-stage">
        <div
          className="circle-rec-ring"
          style={{ ['--p' as string]: `${progress * 360}deg` }}
        />
        <video ref={videoRef} className="circle-rec-video" muted playsInline autoPlay />
        <div className="circle-rec-timer">{fmtDuration(elapsed)}</div>
      </div>

      <div className="circle-rec-bar">
        <button
          type="button"
          className="rec-btn danger"
          onClick={() => {
            cancelledRef.current = true;
            stoppingRef.current = true;
            try {
              recRef.current?.stop();
            } catch {
              /* ignore */
            }
            onClose();
          }}
          title="Отменить"
        >
          <IconTrash size={18} />
        </button>
        <span className="circle-rec-hint">
          {status === 'starting' ? 'Включаю камеру…' : status === 'sending' ? 'Отправляю…' : 'Кружочек · до 60 сек'}
        </span>
        <button
          type="button"
          className="rec-btn primary"
          onClick={() => {
            if (stoppingRef.current) return;
            stoppingRef.current = true;
            try {
              recRef.current?.stop();
            } catch {
              onClose();
            }
          }}
          disabled={status !== 'recording'}
          title="Отправить"
        >
          <IconSend size={18} />
        </button>
      </div>
    </div>
  );
}
