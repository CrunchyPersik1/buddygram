import { useEffect, useRef, useState } from 'react';
import { mountGift } from '../three/engine';
import GiftArt from './GiftArt';

type Props = {
  id: string;
  size?: number;
  className?: string;
};

/**
 * 3D-подарок: WebGL-рендер в собственный <canvas>.
 * Если WebGL недоступен — тихо откатывается на плоскую SVG-картинку.
 */
export default function Gift3D({ id, size = 72, className }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(size * dpr);
    el.height = Math.round(size * dpr);

    const stop = mountGift(el, id);
    if (!stop) {
      setFallback(true);
      return;
    }
    return stop;
  }, [id, size]);

  if (fallback) return <GiftArt id={id} size={size} />;

  return (
    <canvas
      ref={ref}
      className={`gift3d${className ? ' ' + className : ''}`}
      style={{ width: size, height: size }}
      aria-hidden
    />
  );
}
