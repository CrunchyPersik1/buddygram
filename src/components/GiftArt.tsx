import { useId } from 'react';

type Props = {
  id: string;
  size?: number;
  animated?: boolean;
  className?: string;
};

/**
 * Подарки нарисованы вручную в SVG, без внешних ассетов.
 * «buddy» — настоящая 3D-коробка на CSS-трансформах.
 */
export default function GiftArt({ id, size = 72, animated = true, className }: Props) {
  const raw = useId();
  const u = raw.replace(/[^a-zA-Z0-9]/g, '');
  const cls = `gift-art${animated ? ' animated' : ''}${className ? ' ' + className : ''}`;
  const box = { width: size, height: size };

  if (id === 'buddy') {
    return (
      <div className={cls} style={box} aria-hidden>
        <div className="gift3d" style={{ ['--gs' as string]: `${size}px` }}>
          <div className="gift3d-box">
            <div className="g3d-face g3d-front" />
            <div className="g3d-face g3d-back" />
            <div className="g3d-face g3d-right" />
            <div className="g3d-face g3d-left" />
            <div className="g3d-face g3d-top" />
            <div className="g3d-face g3d-bottom" />
          </div>
        </div>
      </div>
    );
  }

  const common = {
    viewBox: '0 0 100 100',
    width: size,
    height: size,
    className: cls,
    'aria-hidden': true as const,
  };

  if (id === 'heart') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${u}h`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff9ab8" />
            <stop offset="0.5" stopColor="#ff3d71" />
            <stop offset="1" stopColor="#b3124a" />
          </linearGradient>
        </defs>
        <path
          className="ga-pulse"
          d="M50 85C25 68 11 55 11 39.5 11 27.4 20.5 18.6 31.9 18.6c7.1 0 13.6 3.5 18.1 9 4.5-5.5 11-9 18.1-9C79.5 18.6 89 27.4 89 39.5 89 55 75 68 50 85Z"
          fill={`url(#${u}h)`}
        />
        <ellipse cx="33" cy="35" rx="9" ry="5.6" fill="#fff" opacity="0.5" transform="rotate(-28 33 35)" />
      </svg>
    );
  }

  if (id === 'rose') {
    return (
      <svg {...common}>
        <defs>
          <radialGradient id={`${u}r`} cx="0.38" cy="0.32" r="0.8">
            <stop offset="0" stopColor="#ff9ec4" />
            <stop offset="0.55" stopColor="#f0366f" />
            <stop offset="1" stopColor="#9c0f42" />
          </radialGradient>
        </defs>
        <path d="M50 54v33" stroke="#2e7d32" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M50 74c-13 1-20-5-22-12 11-3 20 1 22 12Z" fill="#43a047" />
        <path d="M50 66c11-1 17-6 18-13-10-2-16 2-18 13Z" fill="#66bb6a" />
        <circle cx="50" cy="38" r="21" fill={`url(#${u}r)`} />
        <path
          d="M50 27c7 0 12 4.6 12 10.6S57 48 50 48s-12-4.4-12-10.4S43 27 50 27Z"
          fill="#c2185b"
          opacity="0.55"
        />
        <path d="M50 33c3.6 0 6.4 2.4 6.4 5.4S53.6 44 50 44s-6.4-2.6-6.4-5.6S46.4 33 50 33Z" fill="#ffd0e0" opacity="0.85" />
        <path d="M31 30c4-9 12-14 19-14" stroke="#ff8fb0" strokeWidth="3" strokeLinecap="round" opacity="0.6" fill="none" />
      </svg>
    );
  }

  if (id === 'cake') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${u}c`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe0b2" />
            <stop offset="1" stopColor="#f0a86a" />
          </linearGradient>
          <linearGradient id={`${u}c2`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3e0" />
            <stop offset="1" stopColor="#ffd1a1" />
          </linearGradient>
        </defs>
        <ellipse cx="50" cy="86" rx="34" ry="6" fill="#000" opacity="0.18" />
        <rect x="20" y="52" width="60" height="32" rx="7" fill={`url(#${u}c)`} />
        <rect x="20" y="52" width="60" height="13" rx="6.5" fill={`url(#${u}c2)`} />
        <path d="M20 60c6 6 12-2 18 3s11-4 17 1 11-3 15 2v4H20Z" fill="#ff8a80" opacity="0.9" />
        <rect x="24" y="72" width="52" height="4" rx="2" fill="#e57373" opacity="0.5" />
        <rect x="47" y="30" width="6" height="22" rx="3" fill="#8d6e63" />
        <path className="ga-flicker" d="M50 12c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14Z" fill="#ffb300" />
        <path d="M50 20c2.4 3.4 3.6 5 3.6 7a3.6 3.6 0 0 1-7.2 0c0-2 1.2-3.6 3.6-7Z" fill="#fff59d" />
        <circle cx="35" cy="66" r="2" fill="#fff" opacity="0.75" />
        <circle cx="64" cy="70" r="1.8" fill="#fff" opacity="0.7" />
      </svg>
    );
  }

  if (id === 'flower') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${u}f`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff0f5" />
            <stop offset="1" stopColor="#f8bbd0" />
          </linearGradient>
        </defs>
        <path d="M32 58 50 92 68 58Z" fill={`url(#${u}f)`} opacity="0.95" />
        <path d="M50 58v34" stroke="#2e7d32" strokeWidth="3" />
        <g>
          <circle cx="50" cy="34" r="9" fill="#ff7043" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse
              key={a}
              cx="50"
              cy="22"
              rx="7"
              ry="10"
              fill="#ffb74d"
              transform={`rotate(${a} 50 34)`}
            />
          ))}
        </g>
        <g>
          <circle cx="31" cy="47" r="6.5" fill="#ffd54f" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="31" cy="39" rx="5" ry="7" fill="#fff59d" transform={`rotate(${a} 31 47)`} />
          ))}
        </g>
        <g>
          <circle cx="69" cy="45" r="6" fill="#ba68c8" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="69" cy="38" rx="4.6" ry="6.4" fill="#e1bee7" transform={`rotate(${a} 69 45)`} />
          ))}
        </g>
      </svg>
    );
  }

  if (id === 'star') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${u}s`} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor="#fff6c2" />
            <stop offset="0.5" stopColor="#ffd54f" />
            <stop offset="1" stopColor="#ff9800" />
          </linearGradient>
        </defs>
        <path
          className="ga-float"
          d="M50 8 61.8 37.5 93 39.4 68.6 59.5 76.4 89.6 50 72.6 23.6 89.6 31.4 59.5 7 39.4 38.2 37.5Z"
          fill={`url(#${u}s)`}
        />
        <path d="M50 24 57.6 44 79 45.3 62.2 58.9 67.5 79.5 50 67.7 32.5 79.5 37.8 58.9 21 45.3 42.4 44Z" fill="#fff8e1" opacity="0.55" />
        <circle className="ga-twinkle" cx="82" cy="20" r="3" fill="#fff" opacity="0.9" />
        <circle className="ga-twinkle" cx="16" cy="66" r="2.2" fill="#fff" opacity="0.7" />
      </svg>
    );
  }

  if (id === 'bear') {
    return (
      <svg {...common}>
        <defs>
          <radialGradient id={`${u}b`} cx="0.4" cy="0.3" r="0.85">
            <stop offset="0" stopColor="#d9a066" />
            <stop offset="1" stopColor="#9c6634" />
          </radialGradient>
        </defs>
        <circle cx="26" cy="30" r="12" fill="#a9702f" />
        <circle cx="74" cy="30" r="12" fill="#a9702f" />
        <circle cx="26" cy="30" r="6.5" fill="#e0b07a" />
        <circle cx="74" cy="30" r="6.5" fill="#e0b07a" />
        <circle cx="50" cy="54" r="32" fill={`url(#${u}b)`} />
        <ellipse cx="50" cy="64" rx="19" ry="15" fill="#f2d3ac" />
        <circle cx="39" cy="47" r="3.6" fill="#3e2723" />
        <circle cx="61" cy="47" r="3.6" fill="#3e2723" />
        <circle cx="40.2" cy="45.8" r="1.3" fill="#fff" />
        <circle cx="62.2" cy="45.8" r="1.3" fill="#fff" />
        <ellipse cx="50" cy="58" rx="6" ry="4.6" fill="#3e2723" />
        <path d="M50 62v4M50 66c-2.4 3-6 3-8 0M50 66c2.4 3 6 3 8 0" stroke="#5d4037" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M38 74c3.6 3 8 4 12 4s8.4-1 12-4" stroke="#c98b52" strokeWidth="2" fill="none" opacity="0.6" />
      </svg>
    );
  }

  if (id === 'rocket') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${u}k`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#eceff1" />
            <stop offset="0.45" stopColor="#ffffff" />
            <stop offset="1" stopColor="#b0bec5" />
          </linearGradient>
        </defs>
        <path className="ga-float" d="M50 8c13 12 19 28 19 44l-9 12H40l-9-12c0-16 6-32 19-44Z" fill={`url(#${u}k)`} />
        <circle cx="50" cy="40" r="9" fill="#4fc3f7" />
        <circle cx="50" cy="40" r="5.4" fill="#0288d1" opacity="0.65" />
        <path d="M40 52 26 70l14-4Z" fill="#ef5350" />
        <path d="M60 52 74 70l-14-4Z" fill="#ef5350" />
        <path className="ga-flicker" d="M50 66c6 6 8 12 8 17 0 5-3.6 9-8 9s-8-4-8-9c0-5 2-11 8-17Z" fill="#ffb300" />
        <path d="M50 74c2.6 3.6 3.6 6.4 3.6 9.2 0 2.8-1.6 4.8-3.6 4.8s-3.6-2-3.6-4.8c0-2.8 1-5.6 3.6-9.2Z" fill="#fff176" />
      </svg>
    );
  }

  if (id === 'cup') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${u}t`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffe082" />
            <stop offset="0.45" stopColor="#ffc107" />
            <stop offset="1" stopColor="#c98f00" />
          </linearGradient>
        </defs>
        <path d="M30 20h40v18c0 12-9 22-20 22s-20-10-20-22Z" fill={`url(#${u}t)`} />
        <path d="M30 24h-8a10 10 0 0 0 0 20h9" stroke="#ffc107" strokeWidth="4" fill="none" />
        <path d="M70 24h8a10 10 0 0 1 0 20h-9" stroke="#ffc107" strokeWidth="4" fill="none" />
        <rect x="46" y="58" width="8" height="14" fill="#e0a800" />
        <path d="M34 74h32l4 10H30Z" fill={`url(#${u}t)`} />
        <path d="M50 30l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6-4.5-4.2 6.1-.7Z" fill="#fff8e1" opacity="0.9" />
        <circle className="ga-twinkle" cx="80" cy="18" r="2.6" fill="#fff" opacity="0.85" />
      </svg>
    );
  }

  if (id === 'diamond') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${u}d`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e0f7ff" />
            <stop offset="0.5" stopColor="#7ee8ff" />
            <stop offset="1" stopColor="#2f8bff" />
          </linearGradient>
        </defs>
        <path d="M30 26h40l16 20-36 38L14 46Z" fill={`url(#${u}d)`} />
        <path d="M30 26 50 46 70 26Z" fill="#ffffff" opacity="0.55" />
        <path d="M14 46h72L50 84Z" fill="#2196f3" opacity="0.28" />
        <path d="M30 26 50 46 14 46Z" fill="#b3e5fc" opacity="0.5" />
        <path d="M70 26 50 46h36Z" fill="#b3e5fc" opacity="0.35" />
        <path d="M50 46v38" stroke="#fff" strokeWidth="1.2" opacity="0.5" />
        <circle className="ga-twinkle" cx="76" cy="20" r="2.4" fill="#fff" />
      </svg>
    );
  }

  if (id === 'crown') {
    return (
      <svg {...common}>
        <defs>
          <linearGradient id={`${u}w`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff3b0" />
            <stop offset="0.5" stopColor="#ffca28" />
            <stop offset="1" stopColor="#c98f00" />
          </linearGradient>
        </defs>
        <path
          d="M16 70 12 30l20 14 18-26 18 26 20-14-4 40Z"
          fill={`url(#${u}w)`}
          stroke="#e0a800"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <rect x="16" y="70" width="68" height="10" rx="4" fill="#ffca28" />
        <circle cx="12" cy="28" r="5" fill="#fff59d" />
        <circle cx="50" cy="16" r="5" fill="#fff59d" />
        <circle cx="88" cy="28" r="5" fill="#fff59d" />
        <circle cx="34" cy="74" r="3" fill="#ff5252" />
        <circle cx="50" cy="74" r="3" fill="#4fc3f7" />
        <circle cx="66" cy="74" r="3" fill="#69f0ae" />
      </svg>
    );
  }

  if (id === 'planet') {
    return (
      <svg {...common}>
        <defs>
          <radialGradient id={`${u}p`} cx="0.35" cy="0.3" r="0.85">
            <stop offset="0" stopColor="#c4b5fd" />
            <stop offset="0.55" stopColor="#7c5cff" />
            <stop offset="1" stopColor="#3b1d8f" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="28" fill={`url(#${u}p)`} />
        <path d="M30 40c10 4 20 2 28-4M24 56c12 5 28 4 40-3" stroke="#c4b5fd" strokeWidth="3" opacity="0.35" fill="none" />
        <ellipse
          cx="50"
          cy="52"
          rx="44"
          ry="12"
          fill="none"
          stroke="#ffd166"
          strokeWidth="4"
          opacity="0.9"
          transform="rotate(-18 50 52)"
        />
        <circle className="ga-twinkle" cx="20" cy="24" r="2.4" fill="#fff" />
        <circle className="ga-twinkle" cx="82" cy="70" r="1.8" fill="#fff" />
        <circle className="ga-float" cx="80" cy="26" r="4" fill="#e0f7ff" opacity="0.85" />
      </svg>
    );
  }

  // запасной вариант
  return (
    <svg {...common}>
      <circle cx="50" cy="50" r="28" fill="#7c5cff" />
      <path d="M50 34v32M34 50h32" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
