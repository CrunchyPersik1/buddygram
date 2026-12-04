export type BannerDef = { id: string; name: string };
export type FrameDef = { id: string; name: string; colors: [string, string, string] };

/** Градиентные баннеры профиля */
export const BANNERS: BannerDef[] = [
  { id: 'aurora', name: 'Аврора' },
  { id: 'sakura', name: 'Сакура' },
  { id: 'avocado', name: 'Авокадо' },
  { id: 'bubbles', name: 'Пузырьки' },
  { id: 'lava', name: 'Лава' },
  { id: 'cyber', name: 'Кибер' },
  { id: 'fog', name: 'Туман' },
  { id: 'toxic', name: 'Токсин' },
  { id: 'sunset', name: 'Закат' },
  { id: 'ocean', name: 'Океан' },
  { id: 'gold', name: 'Золото' },
  { id: 'mono', name: 'Графит' },
];

/** Рамки — и на аватар, и на баннер */
export const FRAMES: FrameDef[] = [
  { id: 'none', name: 'Без рамки', colors: ['#2a2d38', '#3a3e4c', '#2a2d38'] },
  { id: 'gold', name: 'Золото', colors: ['#f7d774', '#b8860b', '#ffe9a8'] },
  { id: 'neon', name: 'Неон', colors: ['#7c5cff', '#22d3ee', '#7c5cff'] },
  { id: 'sakura', name: 'Сакура', colors: ['#ffb7d5', '#ff6fa5', '#ffd9e8'] },
  { id: 'avocado', name: 'Авокадо', colors: ['#c8e06a', '#5a8f3a', '#eaf7b0'] },
  { id: 'bubbles', name: 'Пузырьки', colors: ['#8fe3ff', '#4f7cff', '#c9f4ff'] },
  { id: 'holo', name: 'Голограмма', colors: ['#ff6fa5', '#7c5cff', '#22d3ee'] },
  { id: 'fire', name: 'Пламя', colors: ['#ff8a3d', '#ff3d2e', '#ffd166'] },
  { id: 'ice', name: 'Лёд', colors: ['#bfe9ff', '#5aa9ff', '#eaf7ff'] },
  { id: 'star', name: 'Звёзды', colors: ['#ffe9a8', '#a78bfa', '#ffffff'] },
];

export function bannerClass(id: string | null | undefined): string {
  const found = BANNERS.find((b) => b.id === id);
  return `banner-${found?.id ?? 'aurora'}`;
}

export function frameClass(id: string | null | undefined): string {
  const found = FRAMES.find((f) => f.id === id);
  return `frame-${found?.id ?? 'none'}`;
}

export function frameName(id: string | null | undefined): string {
  return FRAMES.find((f) => f.id === id)?.name ?? 'Без рамки';
}

export function bannerName(id: string | null | undefined): string {
  return BANNERS.find((b) => b.id === id)?.name ?? 'Аврора';
}
