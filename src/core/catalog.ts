import type { CosmeticItem, FoodItem, MiniGameMeta, StageId } from './types';

export function xpRequired(level: number): number {
  return 40 + level * 12;
}

export function stageForLevel(level: number): StageId {
  if (level <= 0) return 'egg';
  if (level <= 5) return 'baby';
  if (level <= 15) return 'child';
  if (level <= 30) return 'teen';
  return 'adult';
}

export const STAGE_ORDER: StageId[] = ['egg', 'baby', 'child', 'teen', 'adult'];

export const STAGE_MIN_LEVEL: Record<StageId, number> = {
  egg: 0,
  baby: 1,
  child: 6,
  teen: 16,
  adult: 31,
};

export const STAGE_REWARD_MULTIPLIER: Record<StageId, number> = {
  egg: 1.0,
  baby: 1.0,
  child: 1.25,
  teen: 1.5,
  adult: 1.85,
};

// Exact unified food & medicine list from Sproxi v1.0 specification (page 9)
export const FOOD_CATALOG: FoodItem[] = [
  {
    id: 'dewdrop',
    cost: 0,
    hunger: 8,
    joy: 0,
    energy: 0,
    accentColor: '#7EC8E3',
  },
  {
    id: 'wild_berry',
    cost: 10,
    hunger: 15,
    joy: 5,
    energy: 0,
    accentColor: '#D95D78',
  },
  {
    id: 'honey_cookie',
    cost: 20,
    hunger: 20,
    joy: 15,
    energy: 0,
    isSweet: true,
    accentColor: '#E8A849',
  },
  {
    id: 'warm_soup',
    cost: 25,
    hunger: 35,
    joy: 0,
    energy: 5,
    accentColor: '#E07A5F',
  },
  {
    id: 'fruit_bowl',
    cost: 30,
    hunger: 30,
    joy: 10,
    energy: 0,
    accentColor: '#8BC34A',
  },
  {
    id: 'warm_cocoa',
    cost: 30,
    hunger: 15,
    joy: 0,
    energy: 20,
    accentColor: '#8D5B4C',
  },
  {
    id: 'golden_nectar',
    cost: 60,
    hunger: 45,
    joy: 20,
    energy: 20,
    accentColor: '#F4B942',
  },
  {
    id: 'herbal_remedy',
    cost: 35,
    hunger: 5,
    joy: 0,
    energy: 5,
    isRemedy: true,
    accentColor: '#5C8D3E',
  },
];

export const COSMETIC_CATALOG: CosmeticItem[] = [
  // Heart aura colors
  { id: 'heart_gold', slot: 'heartColor', cost: 0, color: '#FFD166' },
  { id: 'heart_rose', slot: 'heartColor', cost: 65, color: '#FF8FA3' },
  { id: 'heart_mint', slot: 'heartColor', cost: 65, color: '#5EEAD4' },
  { id: 'heart_sky', slot: 'heartColor', cost: 80, color: '#7DD3FC' },
  { id: 'heart_lavender', slot: 'heartColor', cost: 95, color: '#C4B5FD' },

  // Hats
  { id: 'hat_beret', slot: 'hat', cost: 75, color: '#D47B62', secondaryColor: '#5C8D3E' },
  { id: 'hat_sunhat', slot: 'hat', cost: 90, color: '#E9D5A1', secondaryColor: '#76A87E' },
  { id: 'hat_crown', slot: 'hat', cost: 140, color: '#8BC34A', secondaryColor: '#FFD166' },

  // Glasses
  { id: 'glasses_round', slot: 'glasses', cost: 70, color: '#3E352F', secondaryColor: '#D6E8E2' },
  { id: 'glasses_sun', slot: 'glasses', cost: 110, color: '#2B3A33', secondaryColor: '#FFD166' },

  // Neckwear
  { id: 'neck_bowtie', slot: 'neck', cost: 60, color: '#E07A5F' },
  { id: 'neck_scarf', slot: 'neck', cost: 85, color: '#C96F53', secondaryColor: '#F3DFC1' },
  { id: 'neck_bell', slot: 'neck', cost: 95, color: '#6EB5A8', secondaryColor: '#FFD166' },

  // Cozy Room Decor (can equip multiple simultaneously!)
  { id: 'room_lights', slot: 'room', cost: 45, color: '#FFD97D', secondaryColor: '#FFF5D6' },
  { id: 'room_plant', slot: 'room', cost: 55, color: '#5A8E4B', secondaryColor: '#C87953' },
  { id: 'room_cushion', slot: 'room', cost: 60, color: '#7D9E74', secondaryColor: '#EBD9B7' },
  { id: 'room_lantern', slot: 'room', cost: 65, color: '#F2B866', secondaryColor: '#A0653B' },
  { id: 'room_mobile', slot: 'room', cost: 85, color: '#E8B858', secondaryColor: '#88B472' },
];

export const MINI_GAMES: MiniGameMeta[] = [
  {
    id: 'dewdrop_catch',
    energyCost: 8,
    fastGame: true,
    baseCoins: 18,
    baseXp: 24,
  },
  {
    id: 'cloud_hop',
    energyCost: 8,
    fastGame: true,
    baseCoins: 20,
    baseXp: 26,
  },
  {
    id: 'heart_rhythm',
    energyCost: 6,
    fastGame: false,
    baseCoins: 16,
    baseXp: 22,
  },
  {
    id: 'smoothie_bar',
    energyCost: 6,
    fastGame: false,
    baseCoins: 18,
    baseXp: 24,
  },
];

export const CONTINENTS = [
  { id: 'EU' as const, x: 52, y: 31 },
  { id: 'NA' as const, x: 22, y: 34 },
  { id: 'SA' as const, x: 31, y: 67 },
  { id: 'AF' as const, x: 52, y: 57 },
  { id: 'AS' as const, x: 74, y: 37 },
  { id: 'OC' as const, x: 83, y: 72 },
];
