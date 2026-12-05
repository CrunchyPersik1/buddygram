export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type GiftKind = 'regular' | 'nft';

export type GiftDef = {
  id: string;
  name: string;
  price: number;
  rarity: Rarity;
  hint: string;
  kind: GiftKind;
};

/**
 * Ровно те 11 подарков, что продаются в Telegram (getAvailableGifts),
 * с теми же ценами: 15 / 25 / 50 / 100. Валюта у нас своя — buddy.
 * Порядок и цены совпадают с public.gift_catalog — цену всё равно проверяет сервер.
 */
export const GIFTS: GiftDef[] = [
  { id: 'heart', name: 'Сердце', price: 15, rarity: 'common', kind: 'regular', hint: 'Просто и искренне' },
  { id: 'bear', name: 'Мишка', price: 15, rarity: 'common', kind: 'regular', hint: 'Плюшевый талисман' },
  { id: 'gift', name: 'Подарок', price: 25, rarity: 'common', kind: 'regular', hint: 'Коробка с сюрпризом' },
  { id: 'rose', name: 'Роза', price: 25, rarity: 'common', kind: 'regular', hint: 'Классика жанра' },
  { id: 'cake', name: 'Тортик', price: 50, rarity: 'rare', kind: 'regular', hint: 'С днём рождения!' },
  { id: 'bouquet', name: 'Букет', price: 50, rarity: 'rare', kind: 'regular', hint: 'Целый букет цветов' },
  { id: 'rocket', name: 'Ракета', price: 50, rarity: 'rare', kind: 'regular', hint: 'Полетели' },
  { id: 'champagne', name: 'Шампанское', price: 50, rarity: 'rare', kind: 'regular', hint: 'За праздник' },
  { id: 'cup', name: 'Кубок', price: 100, rarity: 'epic', kind: 'regular', hint: 'За первое место' },
  { id: 'ring', name: 'Кольцо', price: 100, rarity: 'epic', kind: 'regular', hint: 'С камнем' },
  { id: 'gem', name: 'Алмаз', price: 100, rarity: 'epic', kind: 'regular', hint: 'Твёрдо и дорого' },
];

/**
 * Первые пять коллекционных подарков (NFT). Модели — базовые, без апгрейдов:
 * арт взят из официальных коллекций Telegram (Jelly Bunnies, Berry Boxes,
 * Jingle Bells, Santa Hats, Scared Cats).
 */
export const NFT_GIFTS: GiftDef[] = [
  {
    id: 'jelly-bunny',
    name: 'Jelly Bunny',
    price: 500,
    rarity: 'legendary',
    hint: 'Желейный кролик на тарелке',
    kind: 'nft',
  },
  {
    id: 'berry-box',
    name: 'Berry Box',
    price: 700,
    rarity: 'legendary',
    hint: 'Коробка с ягодами в шоколаде',
    kind: 'nft',
  },
  {
    id: 'jingle-bells',
    name: 'Jingle Bells',
    price: 900,
    rarity: 'legendary',
    hint: 'Золотые бубенцы с бантом',
    kind: 'nft',
  },
  {
    id: 'santa-hat',
    name: 'Santa Hat',
    price: 1100,
    rarity: 'legendary',
    hint: 'Шапка Санты с помпоном',
    kind: 'nft',
  },
  {
    id: 'scared-cat',
    name: 'Scared Cat',
    price: 1500,
    rarity: 'legendary',
    hint: 'Испуганный кот с круглыми глазами',
    kind: 'nft',
  },
];

/** Всё, что можно подарить: 11 обычных + 5 коллекционных */
export const ALL_GIFTS: GiftDef[] = [...GIFTS, ...NFT_GIFTS];

export const isNftGift = (id: string | null | undefined): boolean =>
  !!id && NFT_GIFTS.some((g) => g.id === id);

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
  return ALL_GIFTS.find((g) => g.id === id) ?? null;
}

export function fmtBuddy(value: number): string {
  return value.toLocaleString('ru-RU');
}
