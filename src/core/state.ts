import { COSMETIC_CATALOG, FOOD_CATALOG, STAGE_MIN_LEVEL, STAGE_ORDER, stageForLevel, xpRequired } from './catalog';
import { clampStat, getWeekStartKey, simulateElapsedTime, toDateKey } from './timeSim';
import type {
  BadgeId,
  ContinentId,
  DailyRitualId,
  DailyRitualsState,
  EmotionId,
  FoodId,
  GameMode,
  Language,
  MemoryEvent,
  MiniGameId,
  MoodValue,
  RoomId,
  SproxiState,
  StageId,
} from './types';

export const SAVE_KEY = 'sproxi_save_v2';
const IDB_NAME = 'sproxi_db';
const IDB_STORE = 'saves';

function randomId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
}

export function createDefaultState(now = Date.now()): SproxiState {
  const weekStart = getWeekStartKey(now);
  return {
    schemaVersion: 2,
    onboarded: false,
    language: 'sl',
    muted: false,
    liteMode: false,
    name: 'Kalček',
    mode: 'balanced',
    createdAt: now,
    lastTickAt: now,

    level: 1,
    xp: 0,
    stage: 'baby',
    coins: 75,

    hunger: 82,
    joy: 86,
    energy: 88,
    hygiene: 90,

    asleep: false,
    sleepStartedAt: null,
    sick: false,
    sickSince: null,
    remedyTakenAt: null,
    coldRiskHours: 0,
    tummyAcheUntil: null,
    consecutiveDewdrops: 0,
    consecutiveCookies: 0,
    wokenGrumpyUntil: null,
    proudUntil: null,
    curiousUntil: null,
    forcedEmotion: null,

    hibernating: false,
    hibernationRecovery: {
      remedy: false,
      warmMeal: false,
      bath: false,
      hug: false,
    },

    streakDays: 1,
    lastActiveDate: toDateKey(now),
    streakShields: 1,
    lastShieldGrantWeek: weekStart,

    focus: {
      active: false,
      startedAt: null,
      endAt: null,
      minutes: 25,
    },
    habits: [
      {
        id: 'habit_water',
        titleSl: 'Popij kozarec vode',
        titleEn: 'Drink a glass of water',
        completedDates: [],
      },
      {
        id: 'habit_move',
        titleSl: '15 min gibanja ali raztezanja',
        titleEn: '15 min movement or stretch',
        completedDates: [],
      },
      {
        id: 'habit_nophone',
        titleSl: 'Brez telefona prvih 15 min zjutraj',
        titleEn: 'No phone for first 15 min in morning',
        completedDates: [],
      },
    ],
    moodLog: [],
    bedtimeHour: 22,
    bedtimeMinute: 30,
    bedtimeEnabled: true,

    ownedCosmetics: ['heart_gold'],
    equippedCosmetics: {
      hat: null,
      glasses: null,
      neck: null,
      heartColor: 'heart_gold',
    },
    equippedRoomDecor: [],
    roomId: 'cottage',
    autoRoomSwitch: true,
    visitedRooms: ['cottage'],
    totalFeeds: 0,
    claimedBadges: [],
    dailyRituals: {
      date: toDateKey(now),
      fedCount: 0,
      petCount: 0,
      activityDone: false,
      claimedIds: [],
    },

    lineageId: randomId('SPR'),
    parentLineageId: null,
    parentName: null,
    seeds: {
      available: 0,
      given: [],
      continentsReached: ['EU'],
      treesPlanted: 0,
    },

    memoryEvents: [],
    dailyChest: {
      lastClaimDate: null,
    },
    weeklyStats: {
      weekStart,
      focusMinutes: 0,
      habitsCompleted: 0,
      miniGamesPlayed: 0,
      petsCount: 0,
    },
    highScores: {
      dewdrop_catch: 0,
      cloud_hop: 0,
      heart_rhythm: 0,
      smoothie_bar: 0,
    },
    evolutionCelebrationStage: null,
  };
}

export function mergeWithDefaultState(raw: Partial<SproxiState> | null | undefined): SproxiState {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;

  return {
    ...def,
    ...raw,
    schemaVersion: 2,
    focus: { ...def.focus, ...(raw.focus || {}) },
    hibernationRecovery: { ...def.hibernationRecovery, ...(raw.hibernationRecovery || {}) },
    equippedCosmetics: { ...def.equippedCosmetics, ...(raw.equippedCosmetics || {}) },
    equippedRoomDecor: Array.isArray(raw.equippedRoomDecor) ? raw.equippedRoomDecor : [],
    roomId: (['cottage', 'kitchen', 'bath', 'garden', 'bedroom'] as RoomId[]).includes(raw.roomId as RoomId)
      ? (raw.roomId as RoomId)
      : 'cottage',
    autoRoomSwitch: typeof raw.autoRoomSwitch === 'boolean' ? raw.autoRoomSwitch : true,
    visitedRooms:
      Array.isArray(raw.visitedRooms) && raw.visitedRooms.length > 0
        ? raw.visitedRooms
        : ['cottage'],
    totalFeeds: typeof raw.totalFeeds === 'number' ? raw.totalFeeds : 0,
    claimedBadges: Array.isArray(raw.claimedBadges) ? raw.claimedBadges : [],
    dailyRituals: ensureTodayRituals(raw.dailyRituals),
    seeds: {
      ...def.seeds,
      ...(raw.seeds || {}),
      given: Array.isArray(raw.seeds?.given) ? raw.seeds.given : def.seeds.given,
      continentsReached:
        Array.isArray(raw.seeds?.continentsReached) && raw.seeds.continentsReached.length > 0
          ? raw.seeds.continentsReached
          : def.seeds.continentsReached,
    },
    dailyChest: { ...def.dailyChest, ...(raw.dailyChest || {}) },
    weeklyStats: { ...def.weeklyStats, ...(raw.weeklyStats || {}) },
    highScores: { ...def.highScores, ...(raw.highScores || {}) },
    habits: Array.isArray(raw.habits) && raw.habits.length > 0 ? raw.habits : def.habits,
    moodLog: Array.isArray(raw.moodLog) ? raw.moodLog : [],
    ownedCosmetics:
      Array.isArray(raw.ownedCosmetics) && raw.ownedCosmetics.length > 0
        ? raw.ownedCosmetics
        : def.ownedCosmetics,
    memoryEvents: Array.isArray(raw.memoryEvents) ? raw.memoryEvents.slice(-8) : [],
  };
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadSavedState(): Promise<SproxiState> {
  let raw: Partial<SproxiState> | null = null;

  // localStorage je vedno zapisan prvi in vanj piše tudi prenos iz oblaka, zato ima prednost.
  try {
    const ls = localStorage.getItem(SAVE_KEY);
    if (ls) raw = JSON.parse(ls) as Partial<SproxiState>;
  } catch {
    raw = null;
  }

  const db = raw ? null : await openIdb();
  if (db) {
    raw = await new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(SAVE_KEY);
        req.onsuccess = () => resolve((req.result as Partial<SproxiState>) || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  const merged = mergeWithDefaultState(raw);
  return simulateElapsedTime(merged, Date.now());
}

let saveTimer: number | null = null;

export function saveStateDebounced(state: SproxiState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota issues in private browsing
  }
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
  }
  saveTimer = window.setTimeout(async () => {
    const db = await openIdb();
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, SAVE_KEY);
    } catch {
      // Ignore IDB write error
    }
  }, 300);
}

export function pushMemory(
  state: SproxiState,
  type: MemoryEvent['type'],
  detail?: string,
  now = Date.now(),
): MemoryEvent[] {
  return [
    ...state.memoryEvents,
    { id: `${type}_${now}_${Math.random().toString(36).slice(2, 5)}`, type, timestamp: now, detail },
  ].slice(-8);
}

export function grantXpAndCoins(
  state: SproxiState,
  xpGain: number,
  coinGain: number,
  now = Date.now(),
): { state: SproxiState; leveledUp: boolean; evolvedTo: StageId | null } {
  let level = state.level;
  let xp = state.xp + xpGain;
  let stage = state.stage;
  let seedsAvailable = state.seeds.available;
  let leveledUp = false;
  let evolvedTo: StageId | null = null;
  let memoryEvents = state.memoryEvents;

  while (level < 50 && xp >= xpRequired(level)) {
    xp -= xpRequired(level);
    level += 1;
    leveledUp = true;
    const nextStage = stageForLevel(level);
    if (nextStage !== stage) {
      stage = nextStage;
      evolvedTo = nextStage;
      // Grant first seed at Child (Lvl 6), plus 1 at Teen & Adult!
      if (nextStage === 'child' || nextStage === 'teen' || nextStage === 'adult') {
        seedsAvailable += 1;
      }
      memoryEvents = [
        ...memoryEvents,
        { id: `evolved_${now}`, type: 'evolved' as const, timestamp: now, detail: nextStage },
      ].slice(-8);
    }
  }

  return {
    leveledUp,
    evolvedTo,
    state: {
      ...state,
      level,
      xp,
      stage,
      coins: state.coins + coinGain,
      seeds: {
        ...state.seeds,
        available: seedsAvailable,
      },
      memoryEvents,
      evolutionCelebrationStage: evolvedTo ?? state.evolutionCelebrationStage,
    },
  };
}

export function touchActiveStreak(state: SproxiState, now = Date.now()): SproxiState {
  const today = toDateKey(now);
  if (state.lastActiveDate === today) return state;
  return {
    ...state,
    streakDays: state.streakDays + 1,
    lastActiveDate: today,
  };
}

export function applyFood(
  state: SproxiState,
  foodId: FoodId,
  now = Date.now(),
): { state: SproxiState; error?: 'coins'; event?: 'tummy_ache' | 'dewdrop_grumpy' | 'remedy' | 'hibernation_wake' } {
  const item = FOOD_CATALOG.find((f) => f.id === foodId);
  if (!item) return { state };
  if (state.coins < item.cost) return { state, error: 'coins' };

  let next: SproxiState = {
    ...state,
    coins: state.coins - item.cost,
    totalFeeds: (state.totalFeeds || 0) + 1,
    asleep: false,
    sleepStartedAt: null,
    hunger: clampStat(state.hunger + item.hunger),
    joy: clampStat(state.joy + item.joy),
    energy: clampStat(state.energy + item.energy),
    memoryEvents: pushMemory(state, 'fed', foodId, now),
  };

  let event: 'tummy_ache' | 'dewdrop_grumpy' | 'remedy' | 'hibernation_wake' | undefined;

  // Track consecutive dewdrops (3 in a row = grumpy)
  if (foodId === 'dewdrop') {
    next.consecutiveDewdrops = state.consecutiveDewdrops + 1;
    if (next.consecutiveDewdrops >= 3) {
      event = 'dewdrop_grumpy';
    }
  } else {
    next.consecutiveDewdrops = 0;
  }

  // Track consecutive honey cookies (3 in a row = tummy ache -15 energy)
  if (item.isSweet) {
    next.consecutiveCookies = state.consecutiveCookies + 1;
    if (next.consecutiveCookies >= 3) {
      next.energy = clampStat(next.energy - 15);
      next.tummyAcheUntil = now + 1000 * 60 * 10; // 10 min
      next.consecutiveCookies = 0;
      next.memoryEvents = pushMemory(next, 'tummy_ache', undefined, now);
      event = 'tummy_ache';
    }
  } else {
    next.consecutiveCookies = 0;
  }

  // Herbal remedy
  if (item.isRemedy) {
    next.remedyTakenAt = now;
    event = 'remedy';
    if (next.hibernating) {
      next.hibernationRecovery = { ...next.hibernationRecovery, remedy: true };
    }
  }

  // Hibernation warm meal step
  if (next.hibernating && (foodId === 'warm_soup' || foodId === 'warm_cocoa' || foodId === 'golden_nectar')) {
    next.hibernationRecovery = { ...next.hibernationRecovery, warmMeal: true };
  }

  // Check hibernation wake
  if (next.hibernating) {
    const r = next.hibernationRecovery;
    if (r.remedy && r.warmMeal && r.bath && r.hug) {
      next = wakeFromHibernation(next, now);
      event = 'hibernation_wake';
    }
  }

  const progressed = grantXpAndCoins(touchActiveStreak(next, now), item.cost === 0 ? 4 : 10, 0, now);
  return { state: progressed.state, event };
}

export function wakeFromHibernation(state: SproxiState, now = Date.now()): SproxiState {
  return {
    ...state,
    hibernating: false,
    sick: false,
    sickSince: null,
    remedyTakenAt: null,
    hunger: Math.max(60, state.hunger),
    joy: Math.max(65, state.joy),
    energy: Math.max(65, state.energy),
    hygiene: Math.max(70, state.hygiene),
    hibernationRecovery: { remedy: false, warmMeal: false, bath: false, hug: false },
    memoryEvents: pushMemory(state, 'comforted', 'hibernation', now),
  };
}

export function buyOrEquipCosmetic(
  state: SproxiState,
  cosmeticId: string,
): { state: SproxiState; error?: 'coins'; action?: 'bought' | 'equipped' | 'unequipped' } {
  const item = COSMETIC_CATALOG.find((c) => c.id === cosmeticId);
  if (!item) return { state };

  const owned = state.ownedCosmetics.includes(cosmeticId);

  // Room decor items can be placed/removed independently (multi-equip)
  if (item.slot === 'room') {
    if (!owned) {
      if (state.coins < item.cost) return { state, error: 'coins' };
      return {
        action: 'bought',
        state: {
          ...state,
          coins: state.coins - item.cost,
          ownedCosmetics: [...state.ownedCosmetics, cosmeticId],
          equippedRoomDecor: state.equippedRoomDecor.includes(cosmeticId)
            ? state.equippedRoomDecor
            : [...state.equippedRoomDecor, cosmeticId],
        },
      };
    }

    const isPlaced = state.equippedRoomDecor.includes(cosmeticId);
    return {
      action: isPlaced ? 'unequipped' : 'equipped',
      state: {
        ...state,
        equippedRoomDecor: isPlaced
          ? state.equippedRoomDecor.filter((id) => id !== cosmeticId)
          : [...state.equippedRoomDecor, cosmeticId],
      },
    };
  }

  if (!owned) {
    if (state.coins < item.cost) return { state, error: 'coins' };
    return {
      action: 'bought',
      state: {
        ...state,
        coins: state.coins - item.cost,
        ownedCosmetics: [...state.ownedCosmetics, cosmeticId],
        equippedCosmetics: {
          ...state.equippedCosmetics,
          [item.slot]: cosmeticId,
        },
      },
    };
  }

  const currentInSlot = state.equippedCosmetics[item.slot];
  if (currentInSlot === cosmeticId && item.slot !== 'heartColor') {
    return {
      action: 'unequipped',
      state: {
        ...state,
        equippedCosmetics: {
          ...state.equippedCosmetics,
          [item.slot]: null,
        },
      },
    };
  }

  return {
    action: 'equipped',
    state: {
      ...state,
      equippedCosmetics: {
        ...state.equippedCosmetics,
        [item.slot]: cosmeticId,
      },
    },
  };
}

export function advanceToNextStage(state: SproxiState, now = Date.now()): SproxiState {
  const idx = STAGE_ORDER.indexOf(state.stage);
  const nextStage: StageId = STAGE_ORDER[(idx + 1) % STAGE_ORDER.length];
  const targetLevel = STAGE_MIN_LEVEL[nextStage];
  const seedsAvailable =
    nextStage === 'child' || nextStage === 'teen' || nextStage === 'adult'
      ? state.seeds.available + 1
      : state.seeds.available;

  return {
    ...state,
    level: targetLevel,
    xp: 0,
    stage: nextStage,
    seeds: {
      ...state.seeds,
      available: seedsAvailable,
    },
    evolutionCelebrationStage: nextStage === 'egg' ? null : nextStage,
    memoryEvents: pushMemory(state, 'evolved', nextStage, now),
  };
}

export function createGiftSeedCode(state: SproxiState, continent: ContinentId = 'EU'): string {
  const heart = state.equippedCosmetics.heartColor.replace('heart_', '').toUpperCase();
  const shortName = state.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'KALCEK';
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SPROXI-${continent}-${heart}-${shortName}-${rand}`;
}

export function parseSeedCode(code: string): { continent: ContinentId; heartColor: string; parentName: string } | null {
  const clean = code.trim().toUpperCase();
  const parts = clean.split('-');
  if (parts.length < 4 || parts[0] !== 'SPROXI') return null;
  const validContinents: ContinentId[] = ['EU', 'NA', 'SA', 'AF', 'AS', 'OC'];
  const continent = validContinents.includes(parts[1] as ContinentId) ? (parts[1] as ContinentId) : 'EU';
  const heartKey = `heart_${parts[2].toLowerCase()}`;
  const validHeart = COSMETIC_CATALOG.some((c) => c.id === heartKey) ? heartKey : 'heart_gold';
  return {
    continent,
    heartColor: validHeart,
    parentName: parts[3] || 'Sproxi',
  };
}

export function applyOnboarding(
  state: SproxiState,
  name: string,
  mode: GameMode,
  lang: Language,
  startAsEgg = true,
): SproxiState {
  const trimmed = name.trim() || (lang === 'sl' ? 'Kalček' : 'Sproxi');
  return {
    ...state,
    onboarded: true,
    name: trimmed,
    mode,
    language: lang,
    level: startAsEgg ? 0 : 1,
    stage: startAsEgg ? 'egg' : 'baby',
    xp: 0,
    lastTickAt: Date.now(),
  };
}

export function logMoodEntry(
  state: SproxiState,
  mood: MoodValue,
  note: string,
  now = Date.now(),
): SproxiState {
  const date = toDateKey(now);
  const existingIdx = state.moodLog.findIndex((m) => m.date === date);
  const nextLog = [...state.moodLog];
  const entry = { date, mood, note: note.trim() || undefined, timestamp: now };
  if (existingIdx >= 0) {
    nextLog[existingIdx] = entry;
  } else {
    nextLog.push(entry);
  }
  const trimmed = nextLog.slice(-60);
  const joyBoost = mood <= 2 ? 10 : 6;
  const progressed = grantXpAndCoins(
    touchActiveStreak(
      {
        ...state,
        moodLog: trimmed,
        joy: clampStat(state.joy + joyBoost),
        memoryEvents: pushMemory(state, 'mood_logged', String(mood), now),
      },
      now,
    ),
    existingIdx >= 0 ? 0 : 18,
    existingIdx >= 0 ? 0 : 12,
    now,
  );
  return progressed.state;
}

export function hasConsecutiveLowMoods(state: SproxiState): boolean {
  const sorted = [...state.moodLog].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length < 3) return false;
  const lastThree = sorted.slice(-3);
  return lastThree.every((e) => e.mood <= 2);
}

export function ensureTodayRituals(
  rituals: Partial<DailyRitualsState> | undefined,
  now = Date.now(),
): DailyRitualsState {
  const today = toDateKey(now);
  if (!rituals || rituals.date !== today) {
    return {
      date: today,
      fedCount: 0,
      petCount: 0,
      activityDone: false,
      claimedIds: [],
    };
  }
  return {
    date: today,
    fedCount: typeof rituals.fedCount === 'number' ? rituals.fedCount : 0,
    petCount: typeof rituals.petCount === 'number' ? rituals.petCount : 0,
    activityDone: Boolean(rituals.activityDone),
    claimedIds: Array.isArray(rituals.claimedIds) ? rituals.claimedIds : [],
  };
}

export function trackDailyRitual(
  state: SproxiState,
  kind: 'feed' | 'pet' | 'activity',
  now = Date.now(),
): SproxiState {
  const cur = ensureTodayRituals(state.dailyRituals, now);
  return {
    ...state,
    dailyRituals: {
      ...cur,
      fedCount: kind === 'feed' ? cur.fedCount + 1 : cur.fedCount,
      petCount: kind === 'pet' ? cur.petCount + 1 : cur.petCount,
      activityDone: kind === 'activity' ? true : cur.activityDone,
    },
  };
}

export function isRitualComplete(rituals: DailyRitualsState, id: DailyRitualId): boolean {
  if (id === 'feed') return rituals.fedCount >= 1;
  if (id === 'pet') return rituals.petCount >= 3;
  return rituals.activityDone;
}

export function visitRoom(state: SproxiState, roomId: RoomId): SproxiState {
  const visited = state.visitedRooms.includes(roomId)
    ? state.visitedRooms
    : [...state.visitedRooms, roomId];
  return {
    ...state,
    roomId,
    visitedRooms: visited,
  };
}

export interface MilestoneBadgeMeta {
  id: BadgeId;
  rewardCoins: number;
  rewardXp: number;
  getProgress: (state: SproxiState) => { current: number; target: number };
}

export const MILESTONE_BADGES: MilestoneBadgeMeta[] = [
  {
    id: 'first_steps',
    rewardCoins: 25,
    rewardXp: 20,
    getProgress: (s) => ({ current: Math.min(2, s.level), target: 2 }),
  },
  {
    id: 'home_explorer',
    rewardCoins: 45,
    rewardXp: 35,
    getProgress: (s) => ({ current: Math.min(5, s.visitedRooms.length), target: 5 }),
  },
  {
    id: 'pet_master',
    rewardCoins: 30,
    rewardXp: 25,
    getProgress: (s) => ({ current: Math.min(10, s.weeklyStats.petsCount), target: 10 }),
  },
  {
    id: 'gourmet',
    rewardCoins: 30,
    rewardXp: 25,
    getProgress: (s) => ({ current: Math.min(5, s.totalFeeds || 0), target: 5 }),
  },
  {
    id: 'deep_focus',
    rewardCoins: 40,
    rewardXp: 35,
    getProgress: (s) => ({ current: Math.min(15, s.weeklyStats.focusMinutes), target: 15 }),
  },
  {
    id: 'playful_spirit',
    rewardCoins: 35,
    rewardXp: 30,
    getProgress: (s) => ({ current: Math.min(3, s.weeklyStats.miniGamesPlayed), target: 3 }),
  },
  {
    id: 'cozy_decorator',
    rewardCoins: 45,
    rewardXp: 30,
    getProgress: (s) => ({ current: Math.min(3, Math.max(0, s.ownedCosmetics.length - 1)), target: 3 }),
  },
  {
    id: 'loyal_streak',
    rewardCoins: 60,
    rewardXp: 45,
    getProgress: (s) => ({ current: Math.min(3, s.streakDays), target: 3 }),
  },
];

export function isBadgeUnlocked(state: SproxiState, badgeId: BadgeId): boolean {
  const meta = MILESTONE_BADGES.find((b) => b.id === badgeId);
  if (!meta) return false;
  const p = meta.getProgress(state);
  return p.current >= p.target;
}

export function claimMilestoneBadge(
  state: SproxiState,
  badgeId: BadgeId,
  now = Date.now(),
): { state: SproxiState; claimed: boolean; coins: number; xp: number; leveledUp: boolean; evolvedTo: StageId | null } {
  const meta = MILESTONE_BADGES.find((b) => b.id === badgeId);
  if (!meta || state.claimedBadges.includes(badgeId) || !isBadgeUnlocked(state, badgeId)) {
    return { state, claimed: false, coins: 0, xp: 0, leveledUp: false, evolvedTo: null };
  }
  const base: SproxiState = {
    ...state,
    joy: clampStat(state.joy + 10),
    claimedBadges: [...state.claimedBadges, badgeId],
  };
  const progressed = grantXpAndCoins(touchActiveStreak(base, now), meta.rewardXp, meta.rewardCoins, now);
  return {
    state: progressed.state,
    claimed: true,
    coins: meta.rewardCoins,
    xp: meta.rewardXp,
    leveledUp: progressed.leveledUp,
    evolvedTo: progressed.evolvedTo,
  };
}

export function claimDailyRitual(
  state: SproxiState,
  ritualId: DailyRitualId,
  now = Date.now(),
): { state: SproxiState; claimed: boolean; coins: number; xp: number; leveledUp: boolean; evolvedTo: StageId | null } {
  const cur = ensureTodayRituals(state.dailyRituals, now);
  if (!isRitualComplete(cur, ritualId) || cur.claimedIds.includes(ritualId)) {
    return { state, claimed: false, coins: 0, xp: 0, leveledUp: false, evolvedTo: null };
  }
  const coins = ritualId === 'activity' ? 30 : 20;
  const xp = ritualId === 'activity' ? 28 : 20;
  const nextBase: SproxiState = {
    ...state,
    joy: clampStat(state.joy + 6),
    dailyRituals: {
      ...cur,
      claimedIds: [...cur.claimedIds, ritualId],
    },
  };
  const progressed = grantXpAndCoins(touchActiveStreak(nextBase, now), xp, coins, now);
  return {
    state: progressed.state,
    claimed: true,
    coins,
    xp,
    leveledUp: progressed.leveledUp,
    evolvedTo: progressed.evolvedTo,
  };
}

export function recordMiniGameResult(
  state: SproxiState,
  gameId: MiniGameId,
  score: number,
  energyCost: number,
  coinsEarned: number,
  xpEarned: number,
  now = Date.now(),
): { state: SproxiState; leveledUp: boolean; evolvedTo: StageId | null } {
  const nextState: SproxiState = trackDailyRitual(
    {
      ...state,
      energy: clampStat(state.energy - energyCost),
      joy: clampStat(state.joy + 14),
      highScores: {
        ...state.highScores,
        [gameId]: Math.max(state.highScores[gameId] || 0, score),
      },
      weeklyStats: {
        ...state.weeklyStats,
        miniGamesPlayed: state.weeklyStats.miniGamesPlayed + 1,
      },
      memoryEvents: pushMemory(state, 'played', `${gameId}:${score}`, now),
    },
    'activity',
    now,
  );
  return grantXpAndCoins(touchActiveStreak(nextState, now), xpEarned, coinsEarned, now);
}
