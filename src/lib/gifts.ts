export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type GiftDef = {
  id: string;
  name: string;
  price: number;
  rarity: Rarity;
  hint: string;
};

/** Каталог совпадает с public.gift_catalog — цену всё равно проверяет сервер */
export const GIFTS: GiftDef[] = [
  { id: 'heart', name: 'Сердце', price: 100, rarity: 'common', hint: 'Просто и искренне' },
  { id: 'rose', name: 'Роза', price: 150, rarity: 'common', hint: 'Классика жанра' },
  { id: 'cake', name: 'Тортик', price: 200, rarity: 'common', hint: 'С днём рождения!' },
  { id: 'flower', name: 'Букет', price: 250, rarity: 'common', hint: 'Целый букет' },
  { id: 'star', name: 'Звезда', price: 400, rarity: 'rare', hint: 'Ты звезда' },
  { id: 'bear', name: 'Мишка Бадди', price: 500, rarity: 'rare', hint: 'Талисман мессенджера' },
  { id: 'rocket', name: 'Ракета', price: 700, rarity: 'rare', hint: 'Полетели' },
  { id: 'cup', name: 'Кубок', price: 1200, rarity: 'epic', hint: 'За первое место' },
  { id: 'diamond', name: 'Алмаз', price: 1500, rarity: 'epic', hint: 'Твёрдо и дорого' },
  { id: 'crown', name: 'Корона', price: 2000, rarity: 'epic', hint: 'Для королей' },
  { id: 'planet', name: 'Планета', price: 5000, rarity: 'legendary', hint: 'Целый мир в подарок' },
  { id: 'buddy', name: 'Бадди', price: 10000, rarity: 'legendary', hint: 'Легендарный 3D-подарок' },
];

export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Обычный',
  rare: 'Редкий',
  epic: 'Эпический',
  legendary: 'Легендарный',
};

export const RARITY_GRADIENT: Record<Rarity, string> = {
  common: 'linear-gradient(135deg, #5d6b8a, #8fa2c4)',
  rare: 'linear-gradient(135deg, #2f7bff, #59d5ff)',
  epic: 'linear-gradient(135deg, #a855f7, #f472b6)',
  legendary: 'linear-gradient(135deg, #ffb03a, #ff5c7a 55%, #a855f7)',
};

export function giftById(id: string | null | undefined): GiftDef | null {
  if (!id) return null;
  return GIFTS.find((g) => g.id === id) ?? null;
}

export function fmtBuddy(value: number): string {
  return value.toLocaleString('ru-RU');
}
