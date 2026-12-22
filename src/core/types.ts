export type Language = 'sl' | 'en';

export type GameMode = 'balanced' | 'cozy' | 'challenge';

export type StageId = 'egg' | 'baby' | 'child' | 'teen' | 'adult';

export type RoomId = 'cottage' | 'kitchen' | 'bath' | 'garden' | 'bedroom';

export type BadgeId =
  | 'first_steps'
  | 'pet_master'
  | 'gourmet'
  | 'home_explorer'
  | 'deep_focus'
  | 'loyal_streak'
  | 'playful_spirit'
  | 'cozy_decorator';

export type DailyRitualId = 'feed' | 'pet' | 'activity';

export interface DailyRitualsState {
  date: string; // YYYY-MM-DD
  fedCount: number;
  petCount: number;
  activityDone: boolean;
  claimedIds: DailyRitualId[];
}

export type EmotionId =
  | 'ecstatic'
  | 'happy'
  | 'proud'
  | 'curious'
  | 'cozy'
  | 'hungry'
  | 'sleepy'
  | 'sleeping'
  | 'sad'
  | 'crying'
  | 'grumpy'
  | 'sick';

export type TouchZone = 'head' | 'heart' | 'belly' | 'sprout';

export type ReactionType =
  | 'pet'
  | 'eat'
  | 'bath'
  | 'medicine'
  | 'levelUp'
  | 'evolve'
  | 'sleep'
  | 'wake'
  | 'play'
  | 'comfort'
  | 'grumpy';

export type FoodId =
  | 'dewdrop'
  | 'wild_berry'
  | 'honey_cookie'
  | 'warm_soup'
  | 'fruit_bowl'
  | 'warm_cocoa'
  | 'golden_nectar'
  | 'herbal_remedy';

export type CosmeticSlot = 'hat' | 'glasses' | 'neck' | 'heartColor' | 'room';

export type MiniGameId = 'dewdrop_catch' | 'cloud_hop' | 'heart_rhythm' | 'smoothie_bar';

export type MoodValue = 1 | 2 | 3 | 4 | 5;

export interface MemoryEvent {
  id: string;
  type:
    | 'fed'
    | 'petted'
    | 'comforted'
    | 'bathed'
    | 'slept'
    | 'woke_early'
    | 'focus_done'
    | 'habit_done'
    | 'mood_logged'
    | 'played'
    | 'tummy_ache'
    | 'sick'
    | 'cured'
    | 'evolved'
    | 'seed_planted';
  timestamp: number;
  detail?: string;
}

export interface HabitItem {
  id: string;
  titleSl: string;
  titleEn: string;
  completedDates: string[]; // YYYY-MM-DD
  custom?: boolean;
}

export interface MoodEntry {
  date: string; // YYYY-MM-DD
  mood: MoodValue;
  note?: string;
  timestamp: number;
}

export interface FocusState {
  active: boolean;
  startedAt: number | null;
  endAt: number | null;
  minutes: number;
  label?: string;
}

export interface HibernationRecovery {
  remedy: boolean;
  warmMeal: boolean;
  bath: boolean;
  hug: boolean;
}

export interface SeedGiven {
  code: string;
  createdAt: number;
  continent: ContinentId;
  recipientName: string;
  reachedLvl5: boolean;
}

export type ContinentId = 'EU' | 'NA' | 'SA' | 'AS' | 'AF' | 'OC';

export interface SeedsState {
  available: number;
  given: SeedGiven[];
  continentsReached: ContinentId[];
  treesPlanted: number;
}

export interface DailyChestState {
  lastClaimDate: string | null;
}

export interface WeeklyStats {
  weekStart: string; // YYYY-MM-DD
  focusMinutes: number;
  habitsCompleted: number;
  miniGamesPlayed: number;
  petsCount: number;
}

export interface SproxiState {
  schemaVersion: number;
  onboarded: boolean;
  language: Language;
  muted: boolean;
  liteMode: boolean;
  name: string;
  mode: GameMode;
  createdAt: number;
  lastTickAt: number;

  // Progression
  level: number;
  xp: number;
  stage: StageId;
  coins: number;

  // Core needs (0..100)
  hunger: number;
  joy: number;
  energy: number;
  hygiene: number;

  // Health & Sleep & Emotion drivers
  asleep: boolean;
  sleepStartedAt: number | null;
  sick: boolean;
  sickSince: number | null;
  remedyTakenAt: number | null;
  coldRiskHours: number;
  tummyAcheUntil: number | null;
  consecutiveDewdrops: number;
  consecutiveCookies: number;
  wokenGrumpyUntil: number | null;
  proudUntil: number | null;
  curiousUntil: number | null;
  forcedEmotion: EmotionId | null;

  // Challenge hibernation
  hibernating: boolean;
  hibernationRecovery: HibernationRecovery;

  // Streak & Dew Shield
  streakDays: number;
  lastActiveDate: string | null;
  streakShields: number;
  lastShieldGrantWeek: string | null;

  // Self-care tools
  focus: FocusState;
  habits: HabitItem[];
  moodLog: MoodEntry[];
  bedtimeHour: number; // 0..23
  bedtimeMinute: number; // 0..59
  bedtimeEnabled: boolean;

  // Cosmetics & Inventory
  ownedCosmetics: string[];
  equippedCosmetics: {
    hat: string | null;
    glasses: string | null;
    neck: string | null;
    heartColor: string;
  };
  equippedRoomDecor: string[];
  roomId: RoomId;
  autoRoomSwitch: boolean;
  visitedRooms: RoomId[];
  totalFeeds: number;
  claimedBadges: BadgeId[];
  dailyRituals: DailyRitualsState;

  // Lineage & Seeds
  lineageId: string;
  parentLineageId: string | null;
  parentName: string | null;
  seeds: SeedsState;

  // Misc
  memoryEvents: MemoryEvent[];
  dailyChest: DailyChestState;
  weeklyStats: WeeklyStats;
  highScores: Record<MiniGameId, number>;
  evolutionCelebrationStage: StageId | null;
}

export interface FoodItem {
  id: FoodId;
  cost: number;
  hunger: number;
  joy: number;
  energy: number;
  hygiene?: number;
  isRemedy?: boolean;
  isSweet?: boolean;
  accentColor: string;
}

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  cost: number;
  color: string;
  secondaryColor?: string;
  minStage?: StageId;
}

export interface MiniGameMeta {
  id: MiniGameId;
  energyCost: number;
  fastGame: boolean; // blocked when sick
  baseCoins: number;
  baseXp: number;
}
