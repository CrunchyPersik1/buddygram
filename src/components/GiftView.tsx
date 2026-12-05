import { useEffect, useRef, useState } from 'react';
import lottie, { type AnimationItem } from 'lottie-web/build/player/esm/lottie_light.min.js';
import { isNftGift } from '../lib/gifts';
import GiftArt from './GiftArt';

type Props = {
  id: string;
  size?: number;
  loop?: boolean;
  className?: string;
};

/**
 * Подарки — оригинальные анимации Telegram (.tgs → Lottie JSON),
 * те же файлы, что присылает getAvailableGifts.
 * Крупные размеры проигрывают анимацию, мелкие берут WebP-превью:
 * 11 одновременно крутящихся Lottie на сетку каталога — лишняя нагрузка.
 */
const ANIMATED_FROM = 80;

const dataCache = new Map<string, unknown>();
const inflight = new Map<string, Promise<unknown>>();

function loadAnimationData(id: string): Promise<unknown> {
  const cached = dataCache.get(id);
  if (cached) return Promise.resolve(cached);

  let request = inflight.get(id);
  if (!request) {
    const url = `${import.meta.env.BASE_URL}gifts/lottie/${id}.json`;
    request = fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        dataCache.set(id, data);
        inflight.delete(id);
        return data;
      })
      .catch((err) => {
        inflight.delete(id);
        throw err;
      });
    inflight.set(id, request);
  }
  return request;
}

export default function GiftView({ id, size = 72, loop = true, className }: Props) {
  const host = useRef<HTMLDivElement>(null);
  // 0 — как задумано, 1 — откат на статичный WebP, 2 — откат на эмодзи
  const [degraded, setDegraded] = useState(0);
  const nft = isNftGift(id);
  const wantAnimation = !nft && size >= ANIMATED_FROM;
  const mode = nft
    ? 'nft'
    : !wantAnimation || degraded >= 1
      ? degraded >= 2
        ? 'emoji'
        : 'webp'
      : 'lottie';

  useEffect(() => {
    if (mode !== 'lottie') return;
    let anim: AnimationItem | null = null;
    let cancelled = false;

    loadAnimationData(id)
      .then((data) => {
        if (cancelled || !host.current) return;
        anim = lottie.loadAnimation({
          container: host.current,
          renderer: 'svg',
          loop,
          autoplay: true,
          animationData: data,
        });
      })
      .catch(() => {
        if (!cancelled) setDegraded(1);
      });

    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, [id, loop, mode]);

  if (mode === 'nft') {
    return (
      <span
        className={`gift-nft${className ? ' ' + className : ''}`}
        style={{ width: size, height: size }}
      >
        <img
          src={`${import.meta.env.BASE_URL}gifts/nft/${id}.webp`}
          width={size}
          height={size}
          alt=""
          draggable={false}
          loading="lazy"
          onError={() => setDegraded(2)}
        />
      </span>
    );
  }

  if (mode === 'emoji') {
    return <GiftArt id={id} size={size} animated={loop} className={className} />;
  }

  if (mode === 'webp') {
    return (
      <img
        className={`gift-img${className ? ' ' + className : ''}`}
        src={`${import.meta.env.BASE_URL}gifts/webp/${id}.webp`}
        width={size}
        height={size}
        alt=""
        draggable={false}
        onError={() => setDegraded(2)}
      />
    );
  }

  return (
    <div
      ref={host}
      className={`gift-lottie${className ? ' ' + className : ''}`}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}
