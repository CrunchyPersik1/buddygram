export type ThemeId = 'buddy' | 'toxin' | 'fog' | 'lava' | 'cyber' | 'aurora' | 'sakura' | 'sunset' | 'ocean';

export type ThemeDef = {
  id: ThemeId;
  name: string;
  tagline: string;
  swatch: [string, string, string];
};

export const THEMES: ThemeDef[] = [
  {
    id: 'buddy',
    name: 'Buddy',
    tagline: 'Классика — фиолетовый космос',
    swatch: ['#0b0d13', '#7c5cff', '#22d3ee'],
  },
  {
    id: 'toxin',
    name: 'Неоновый Токсин',
    tagline: 'Кислотный лайм на глубокой зелени',
    swatch: ['#0a1f00', '#b4ff00', '#5cff8f'],
  },
  {
    id: 'fog',
    name: 'Фиолетовый Туман',
    tagline: 'Мягкая дымка и сирень',
    swatch: ['#150f28', '#a78bfa', '#e0b8ff'],
  },
  {
    id: 'lava',
    name: 'Поток Лавы',
    tagline: 'Раскалённый оранжевый',
    swatch: ['#1a0805', '#ff6b35', '#ffc247'],
  },
  {
    id: 'cyber',
    name: 'КиберВолна',
    tagline: 'Электрический циан и маджента',
    swatch: ['#041220', '#00e5ff', '#ff2fb9'],
  },
  {
    id: 'aurora',
    name: 'Северное сияние',
    tagline: 'Мята и лёд на тёмном небе',
    swatch: ['#06121b', '#37f5b5', '#7dd3fc'],
  },
  {
    id: 'sakura',
    name: 'Сакура',
    tagline: 'Розовый свет вишнёвой ночи',
    swatch: ['#1b0b16', '#ff7eb6', '#ffd1e8'],
  },
  {
    id: 'sunset',
    name: 'Закат',
    tagline: 'Тёплый оранжевый и золото',
    swatch: ['#1a0f16', '#ff8a5c', '#ffd166'],
  },
  {
    id: 'ocean',
    name: 'Глубокий океан',
    tagline: 'Синяя бездна и бирюза',
    swatch: ['#041224', '#3b82f6', '#2dd4bf'],
  },
];

const KEY = 'buddygram:theme';

export function isThemeId(value: string | null | undefined): value is ThemeId {
  return !!value && THEMES.some((t) => t.id === value);
}

export function applyTheme(id: string | null | undefined): ThemeId {
  const theme: ThemeId = isThemeId(id) ? id : 'buddy';
  const root = document.documentElement;
  root.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* приватный режим — не страшно */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const bg = THEMES.find((t) => t.id === theme)?.swatch[0] ?? '#08090d';
    meta.setAttribute('content', bg);
  }
  return theme;
}

export function cachedTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(KEY);
    return isThemeId(raw) ? raw : 'buddy';
  } catch {
    return 'buddy';
  }
}
