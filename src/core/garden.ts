import { GARDEN_STORAGE_KEY } from './raxdevBridge';
import type { FoodId } from './types';

export type CropId = 'wild_berry' | 'fresh_mint' | 'honey_blossom' | 'golden_nectar';

export interface CropMeta {
  id: CropId;
  emoji: string;
  nameSl: string;
  nameEn: string;
  growMinutes: number;
  mrxReward: number;
  yieldsFood: FoodId;
  accent: string;
}

export const CROP_CATALOG: CropMeta[] = [
  {
    id: 'wild_berry',
    emoji: '🍓',
    nameSl: 'Gozdna jagoda',
    nameEn: 'Wild Berry',
    growMinutes: 5,
    mrxReward: 120,
    yieldsFood: 'wild_berry',
    accent: '#E05A7A',
  },
  {
    id: 'fresh_mint',
    emoji: '🌿',
    nameSl: 'Sveža meta',
    nameEn: 'Fresh Mint',
    growMinutes: 12,
    mrxReward: 220,
    yieldsFood: 'fruit_bowl',
    accent: '#5EB6A5',
  },
  {
    id: 'honey_blossom',
    emoji: '🌼',
    nameSl: 'Medeni cvet',
    nameEn: 'Honey Blossom',
    growMinutes: 20,
    mrxReward: 340,
    yieldsFood: 'honey_cookie',
    accent: '#E8A849',
  },
  {
    id: 'golden_nectar',
    emoji: '🍯',
    nameSl: 'Zlati nektar',
    nameEn: 'Golden Nectar',
    growMinutes: 40,
    mrxReward: 550,
    yieldsFood: 'golden_nectar',
    accent: '#D99116',
  },
];

export function getCropMeta(id: CropId): CropMeta {
  return CROP_CATALOG.find((c) => c.id === id) ?? CROP_CATALOG[0];
}

export interface GardenPlot {
  index: number; // 0..4 (0..2 free, 3 = extraPlot4, 4 = extraPlot5)
  cropId: CropId | null;
  plantedAt: number | null;
  readyAt: number | null;
  watered: boolean;
}

export interface GardenState {
  plots: GardenPlot[];
  totalHarvests: number;
  pantry: Partial<Record<FoodId, number>>; // Free harvested meals ready to feed Kalček!
}

export function createDefaultGarden(): GardenState {
  return {
    plots: [0, 1, 2, 3, 4].map((index) => ({
      index,
      cropId: null,
      plantedAt: null,
      readyAt: null,
      watered: false,
    })),
    totalHarvests: 0,
    pantry: {},
  };
}

export function loadGardenState(): GardenState {
  try {
    const raw = window.localStorage.getItem(GARDEN_STORAGE_KEY);
    if (!raw) return createDefaultGarden();
    const parsed = JSON.parse(raw) as Partial<GardenState>;
    const def = createDefaultGarden();
    const plots = def.plots.map((d, idx) => ({
      ...d,
      ...(parsed.plots?.[idx] ?? {}),
      index: idx,
    }));
    return {
      plots,
      totalHarvests: Math.max(0, Math.floor(Number(parsed.totalHarvests ?? 0))),
      pantry: parsed.pantry && typeof parsed.pantry === 'object' ? parsed.pantry : {},
    };
  } catch {
    return createDefaultGarden();
  }
}

export function saveGardenState(garden: GardenState): void {
  try {
    window.localStorage.setItem(GARDEN_STORAGE_KEY, JSON.stringify(garden));
  } catch {
    // Ignore storage errors
  }
}

export function plantCropOnPlot(
  garden: GardenState,
  plotIndex: number,
  cropId: CropId,
  hasGoldenCan: boolean,
  now = Date.now(),
): GardenState {
  const crop = getCropMeta(cropId);
  const growMs = crop.growMinutes * 60 * 1000 * (hasGoldenCan ? 0.5 : 1);
  const plots = garden.plots.map((p) =>
    p.index === plotIndex
      ? {
          ...p,
          cropId,
          plantedAt: now,
          readyAt: now + growMs,
          watered: false,
        }
      : p,
  );
  return { ...garden, plots };
}

export function waterPlot(
  garden: GardenState,
  plotIndex: number,
  now = Date.now(),
): { garden: GardenState; wateredNow: boolean } {
  const target = garden.plots[plotIndex];
  if (!target || !target.cropId || !target.readyAt || target.watered || target.readyAt <= now) {
    return { garden, wateredNow: false };
  }
  const rem = target.readyAt - now;
  const shaved = Math.round(rem * 0.2);
  const plots = garden.plots.map((p) =>
    p.index === plotIndex
      ? {
          ...p,
          watered: true,
          readyAt: Math.max(now, (p.readyAt ?? now) - shaved),
        }
      : p,
  );
  return { garden: { ...garden, plots }, wateredNow: true };
}

export function harvestPlot(
  garden: GardenState,
  plotIndex: number,
  forceInstant = false,
  now = Date.now(),
): { garden: GardenState; harvested: CropMeta | null } {
  const target = garden.plots[plotIndex];
  if (!target || !target.cropId || !target.readyAt) {
    return { garden, harvested: null };
  }
  if (!forceInstant && target.readyAt > now) {
    return { garden, harvested: null };
  }
  const meta = getCropMeta(target.cropId);
  const prevQty = garden.pantry[meta.yieldsFood] ?? 0;
  const plots = garden.plots.map((p) =>
    p.index === plotIndex
      ? {
          ...p,
          cropId: null,
          plantedAt: null,
          readyAt: null,
          watered: false,
        }
      : p,
  );
  return {
    garden: {
      plots,
      totalHarvests: garden.totalHarvests + 1,
      pantry: {
        ...garden.pantry,
        [meta.yieldsFood]: prevQty + 1,
      },
    },
    harvested: meta,
  };
}

export function consumePantryItem(
  garden: GardenState,
  foodId: FoodId,
): { garden: GardenState; consumed: boolean } {
  const qty = garden.pantry[foodId] ?? 0;
  if (qty <= 0) return { garden, consumed: false };
  return {
    garden: {
      ...garden,
      pantry: {
        ...garden.pantry,
        [foodId]: qty - 1,
      },
    },
    consumed: true,
  };
}

export function formatRemainingTime(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
