type Props = {
  id: string;
  size?: number;
  animated?: boolean;
  className?: string;
};

/**
 * Запасной вариант на случай, если WebGL недоступен:
 * тот же набор из 11 подарков Telegram, но системными эмодзи.
 * Основной рендер — настоящий 3D в src/three/models.ts.
 */
const FALLBACK: Record<string, string> = {
  heart: '💗',
  bear: '🧸',
  gift: '🎁',
  rose: '🌹',
  cake: '🎂',
  bouquet: '💐',
  rocket: '🚀',
  champagne: '🍾',
  cup: '🏆',
  ring: '💍',
  gem: '💎',
};

export default function GiftArt({ id, size = 72, animated = true, className }: Props) {
  const glyph = FALLBACK[id] ?? '🎁';
  return (
    <div
      className={`gift-art${animated ? ' animated' : ''}${className ? ' ' + className : ''}`}
      style={{
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.78,
        lineHeight: 1,
        animation: animated ? 'gaFloat 3.2s ease-in-out infinite' : undefined,
      }}
      aria-hidden
    >
      {glyph}
    </div>
  );
}
