import { useEffect, useRef, useState } from 'react';
import { getAudioUrl } from '../lib/api';
import { fmtDuration, waveBars } from '../lib/utils';
import { IconPause, IconPlay } from './Icons';

type Props = { path: string; durationMs: number | null; mine: boolean };

const BARS = 27;

export default function VoicePlayer({ path, durationMs, mine }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(Math.max(0, (durationMs ?? 0) / 1000));

  const heights = useRef(waveBars(path, BARS));

  useEffect(() => {
    let alive = true;
    getAudioUrl(path)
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

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setCurrent(a.currentTime);
    const onMeta = () => {
      if (Number.isFinite(a.duration) && a.duration > 0.2) setDuration(a.duration);
    };
    const onEnd = () => {
      setPlaying(false);
      setCurrent(0);
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onMeta);
    a.addEventListener('ended', onEnd);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('loadedmetadata', onMeta);
      a.removeEventListener('ended', onEnd);
    };
  }, [url]);

  async function toggle() {
    const a = audioRef.current;
    if (!a || !url) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      try {
        await a.play();
        setPlaying(true);
      } catch {
        setFailed(true);
      }
    }
  }

  function seek(e: React.MouseEvent<HTMLDivElement>) {
    const a = audioRef.current;
    if (!a || !url || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    a.currentTime = ratio * duration;
    setCurrent(a.currentTime);
  }

  const ratio = duration > 0 ? Math.min(1, current / duration) : 0;
  const shown = playing || current > 0 ? current : duration;

  return (
    <div className={`voice${mine ? ' mine' : ''}`}>
      <button
        type="button"
        className="voice-play"
        onClick={toggle}
        disabled={!url || failed}
        aria-label={playing ? 'Пауза' : 'Играть'}
      >
        {failed ? (
          <span className="voice-fail">!</span>
        ) : playing ? (
          <IconPause size={16} />
        ) : (
          <IconPlay size={16} />
        )}
      </button>

      <div className="voice-wave" onClick={seek}>
        {heights.current.map((h, i) => (
          <i
            key={i}
            className={i / BARS <= ratio ? 'on' : ''}
            style={{ height: `${Math.round(h * 26) + 4}px` }}
          />
        ))}
      </div>

      <span className="voice-time">{failed ? 'нет доступа' : fmtDuration(shown * 1000)}</span>
      {url ? <audio ref={audioRef} src={url} preload="metadata" /> : null}
    </div>
  );
}
