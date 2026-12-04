import { useEffect, useRef, useState } from 'react';
import { getSignedUrl } from '../lib/api';
import { fmtDuration } from '../lib/utils';
import { IconPause, IconPlay, IconVolume } from './Icons';

type Props = {
  path: string;
  durationMs: number | null;
  mine: boolean;
};

export default function CircleMessage({ path, durationMs, mine }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let alive = true;
    getSignedUrl('circle', path)
      .then((u) => {
        if (alive) setUrl(u);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [path]);

  function toggle() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.muted = muted;
      void v.play().catch(() => setFailed(true));
    } else {
      v.pause();
    }
  }

  return (
    <div className={`circle-msg${mine ? ' mine' : ''}`}>
      <div
        className="circle-msg-ring"
        style={{ ['--p' as string]: `${progress * 360}deg`, ['--dur' as string]: `${durationMs ?? 0}ms` }}
      >
        <div className="circle-msg-inner">
          {failed ? (
            <div className="circle-msg-fail">Кружочек не загрузился</div>
          ) : url ? (
            <video
              ref={videoRef}
              className="circle-msg-video"
              src={url}
              playsInline
              preload="metadata"
              onLoadedMetadata={(e) => {
                // сдвиг на кадр — иначе Chrome показывает чёрный круг до play()
                const v = e.currentTarget;
                try {
                  v.currentTime = Math.min(0.12, (v.duration || 1) * 0.04);
                } catch {
                  /* ignore */
                }
              }}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => {
                setPlaying(false);
                setProgress(0);
              }}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration > 0) setProgress(v.currentTime / v.duration);
              }}
              onClick={toggle}
            />
          ) : (
            <div className="circle-msg-skel" />
          )}

          {!playing ? (
            <button type="button" className="circle-msg-play" onClick={toggle} aria-label="Воспроизвести">
              <IconPlay size={26} />
            </button>
          ) : null}

          <span className="circle-msg-time">
            {playing ? '' : fmtDuration(durationMs)}
          </span>

          <button
            type="button"
            className={`circle-msg-mute${muted ? ' off' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              const next = !muted;
              setMuted(next);
              if (videoRef.current) videoRef.current.muted = next;
            }}
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          >
            <IconVolume size={14} />
            {muted ? <i className="slash" /> : null}
          </button>
        </div>
      </div>
      {playing ? (
        <button type="button" className="circle-msg-pause" onClick={toggle} aria-label="Пауза">
          <IconPause size={16} />
        </button>
      ) : null}
    </div>
  );
}
