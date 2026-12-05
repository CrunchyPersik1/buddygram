export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type GiftDef = {
  id: string;
  name: string;
  price: number;
  rarity: Rarity;
  hint: string;
};

/**
 * Ровно те 11 подарков, что продаются в Telegram (getAvailableGifts),
 * с теми же ценами: 15 / 25 / 50 / 100. Валюта у нас своя — buddy.
 * Порядок и цены совпадают с public.gift_catalog — цену всё равно проверяет сервер.
 */
export const GIFTS: GiftDef[] = [
  { id: 'heart', name: 'Сердце', price: 15, rarity: 'common', hint: 'Просто и искренне' },
  { id: 'bear', name: 'Мишка', price: 15, rarity: 'common', hint: 'Плюшевый талисман' },
  { id: 'gift', name: 'Подарок', price: 25, rarity: 'common', hint: 'Коробка с сюрпризом' },
  { id: 'rose', name: 'Роза', price: 25, rarity: 'common', hint: 'Классика жанра' },
  { id: 'cake', name: 'Тортик', price: 50, rarity: 'rare', hint: 'С днём рождения!' },
  { id: 'bouquet', name: 'Букет', price: 50, rarity: 'rare', hint: 'Целый букет цветов' },
  { id: 'rocket', name: 'Ракета', price: 50, rarity: 'rare', hint: 'Полетели' },
  { id: 'champagne', name: 'Шампанское', price: 50, rarity: 'rare', hint: 'За праздник' },
  { id: 'cup', name: 'Кубок', price: 100, rarity: 'epic', hint: 'За первое место' },
  { id: 'ring', name: 'Кольцо', price: 100, rarity: 'epic', hint: 'С камнем' },
  { id: 'gem', name: 'Алмаз', price: 100, rarity: 'epic', hint: 'Твёрдо и дорого' },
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
