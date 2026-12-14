import { useEffect, useRef, useState } from 'react';
import type { AnimationItem } from 'lottie-web/build/player/esm/lottie_light.min.js';
import { isNftGift } from '../lib/gifts';
import GiftArt from './GiftArt';

type Props = {
  id: string;
  size?: number;
  loop?: boolean;
  className?: string;
};

/**
 * Арт подарка.
 *
 * Обычные 11 — оригинальные Lottie-анимации Telegram (.tgs): от 80px
 * проигрывается анимация, мельче берётся WebP-превью.
 *
 * Коллекционные (NFT) — тот же самый арт, что и раньше, но с официальной
 * анимацией Telegram из `thumb.tgs`: модель, цвета и фон не меняются.
 * Пока анимация грузится, виден HD-каркас из того же файла.
 *
 * lottie-web (~180 КБ) подгружается динамически и только когда анимация
 * реально нужна: на первом экране его нет в бандле.
 */
const ANIMATED_FROM = 80;
const NFT_SHINE_FROM = 80;

type LottieModule = typeof import('lottie-web/build/player/esm/lottie_light.min.js');
let playerPromise: Promise<LottieModule['default']> | null = null;

function loadPlayer(): Promise<LottieModule['default']> {
  if (!playerPromise) {
    playerPromise = import('lottie-web/build/player/esm/lottie_light.min.js').then((mod) => mod.default);
  }
  return playerPromise;
}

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

const nftDataCache = new Map<string, unknown>();
const nftInflight = new Map<string, Promise<unknown>>();

function loadNftAnimationData(id: string): Promise<unknown> {
  const cached = nftDataCache.get(id);
  if (cached) return Promise.resolve(cached);

  let request = nftInflight.get(id);
  if (!request) {
    const url = `${import.meta.env.BASE_URL}gifts/nft/lottie/${id}.json`;
    request = fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        nftDataCache.set(id, data);
        nftInflight.delete(id);
        return data;
      })
      .catch((err) => {
        nftInflight.delete(id);
        throw err;
      });
    nftInflight.set(id, request);
  }
  return request;
}

export default function GiftView({ id, size = 72, loop = true, className }: Props) {
  const host = useRef<HTMLDivElement>(null);
  // 0 — как задумано, 1 — откат на статичный WebP, 2 — откат на эмодзи
  const [degraded, setDegraded] = useState(0);
  // анимация готова — можно убрать статичную подложку
  const [ready, setReady] = useState(false);
  const nft = isNftGift(id);
  const wantAnimation = size >= ANIMATED_FROM;
  const mode = nft
    ? degraded >= 2
      ? 'emoji'
      : 'nft'
    : !wantAnimation || degraded >= 1
      ? degraded >= 2
        ? 'emoji'
        : 'webp'
      : 'lottie';

  useEffect(() => {
    if (mode !== 'lottie') return;
    let anim: AnimationItem | null = null;
    let cancelled = false;
    let reveal = 0;

    setReady(false);

    Promise.all([loadPlayer(), loadAnimationData(id)])
      .then(([lottie, data]) => {
        if (cancelled || !host.current) return;
        anim = lottie.loadAnimation({
          container: host.current,
          renderer: 'svg',
          loop,
          autoplay: true,
          animationData: data,
        });
        anim.addEventListener('DOMLoaded', () => {
          if (!cancelled) setReady(true);
        });
        // страховка: если событие не пришло, всё равно показываем
        reveal = window.setTimeout(() => {
          if (!cancelled) setReady(true);
        }, 500);
      })
      .catch(() => {
        if (!cancelled) setDegraded(1);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(reveal);
      anim?.destroy();
    };
  }, [id, loop, mode]);

  // NFT: официальная анимация того же арта (не модель, не перекраска)
  useEffect(() => {
    if (mode !== 'nft' || !wantAnimation) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let anim: AnimationItem | null = null;
    let cancelled = false;
    let reveal = 0;

    setReady(false);

    Promise.all([loadPlayer(), loadNftAnimationData(id)])
      .then(([lottie, data]) => {
        if (cancelled || !host.current) return;
        anim = lottie.loadAnimation({
          container: host.current,
          renderer: 'svg',
          loop,
          autoplay: true,
          animationData: data,
        });
        anim.addEventListener('DOMLoaded', () => {
          if (!cancelled) setReady(true);
        });
        reveal = window.setTimeout(() => {
          if (!cancelled) setReady(true);
        }, 500);
      })
      .catch(() => {
        // не загрузилось — остаётся прежняя картинка с CSS-движением
        if (!cancelled) setReady(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(reveal);
      anim?.destroy();
    };
  }, [id, loop, mode, wantAnimation]);

  if (mode === 'emoji') {
    return <GiftArt id={id} size={size} animated={loop} className={className} />;
  }

  if (mode === 'nft') {
    const hd = wantAnimation;
    const src = `${import.meta.env.BASE_URL}gifts/nft/${hd ? 'hd/' : ''}${id}.webp`;
    const cls = [
      'gift-nft',
      `gift-nft--${id}`,
      size >= NFT_SHINE_FROM ? 'gift-nft-lg' : '',
      hd && ready ? 'gift-nft--animated' : '',
      className ?? '',
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <span
        className={cls}
        style={{ width: size, height: size, ['--nft-art' as string]: `url(${src})` }}
      >
        <span className="gift-nft-body">
          <img
            className="gift-nft-art"
            src={src}
            width={size}
            height={size}
            alt=""
            draggable={false}
            decoding="async"
            onError={() => setDegraded(2)}
          />
          {hd ? <div ref={host} className="gift-nft-lottie" style={{ opacity: ready ? 1 : 0 }} aria-hidden /> : null}
          {size >= NFT_SHINE_FROM ? <span className="gift-nft-shine" aria-hidden /> : null}
        </span>
      </span>
    );
  }

  if (mode === 'webp') {
    return (
      <img
        className={`gift-img${className ? ' ' + className : ''}`}
        src={`${import.meta.env.BASE_URL}gifts/webp/${wantAnimation ? 'hd/' : ''}${id}.webp`}
        width={size}
        height={size}
        alt=""
        draggable={false}
        decoding="async"
        onError={() => setDegraded(2)}
      />
    );
  }

  return (
    <span
      className={`gift-anim${className ? ' ' + className : ''}`}
      style={{ width: size, height: size }}
    >
      <img
        className="gift-anim-still"
        src={`${import.meta.env.BASE_URL}gifts/webp/${wantAnimation ? 'hd/' : ''}${id}.webp`}
        width={size}
        height={size}
        alt=""
        draggable={false}
        decoding="async"
        style={{ opacity: ready ? 0 : 1 }}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      <div
        ref={host}
        className="gift-lottie"
        style={{ opacity: ready ? 1 : 0 }}
        aria-hidden
      />
    </span>
  );
}
