import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language, SproxiState } from './types';

// ---- RAXDEV GLOBAL TYPE DEFINITIONS ----
export interface RaxdevBridgeState {
  rxCoins?: number;
  raxDiamonds?: number;
}

export interface RaxdevWalletLimits {
  rxLeftToday?: number | null;
}

export interface RaxdevBridge {
  getState: () => RaxdevBridgeState;
  getWalletLimits?: () => RaxdevWalletLimits | null | undefined;
  addDelta: (delta: { rxCoins?: number; raxDiamonds?: number }) => void | Promise<void>;
  recordForge: (rxCost: number, diamonds: number) => void | Promise<void>;
  subscribe: (callback: () => void) => (() => void) | void;
}

export interface RXCloudApi {
  init: (opts: {
    app: string;
    keys: string[];
    mount: string;
    compact?: boolean;
    lang?: 'sl' | 'en';
    every?: number;
    isEmpty?: (snap: Record<string, string>) => boolean;
    describe?: (snap: Record<string, string>) => string;
  }) => void;
  economy?: () => void;
  /** pravi napredek: minute igranja štejejo tudi po dveh urah */
  progress?: () => void;
}

declare global {
  interface Window {
    RAXDEV_BRIDGE?: RaxdevBridge;
    RXCloud?: RXCloudApi;
    RX_ECONOMY_APP?: {
      sl: string[];
      en: string[];
    };
  }
}

// ---- LOCAL STORAGE KEYS (Never written directly to external DB) ----
export const MRX_STORAGE_KEY = 'sproxi_mrx_v1';
export const RAXDEV_UNLOCKS_KEY = 'sproxi_raxdev_unlocks_v1';
export const GARDEN_STORAGE_KEY = 'sproxi_garden_v1';
export const RX_ECONOMY_HINT_KEY = 'sproxi_rx_economy_hint_seen_v1';

export const RAXDEV_CLOUD_KEYS = [
  'sproxi_save_v2', // glavna shranjena igra (SAVE_KEY v state.ts)
  MRX_STORAGE_KEY,
  GARDEN_STORAGE_KEY,
  RAXDEV_UNLOCKS_KEY,
  'sproxi_polaroid_album_v1',
];

export const RAXDEV_CONTACT_URL = 'https://raxdev-apps.github.io/#kontakt';
export const MRX_PER_RX = 1000;
/** Iz lastnih mRX te igre (20.000 na dan). Minute igranja nagradi RXHQ, zato tu ni več potrebno. */
export const MAX_RX_PER_DAY = 20;
const RX_DAY_KEY = 'sproxi_rx_day_v1';
const rxDay = () => new Date().toLocaleDateString('sv-SE');
export function rxUsedToday(): number {
  try { const d = JSON.parse(localStorage.getItem(RX_DAY_KEY) || '{}'); return d.d === rxDay() ? Number(d.n) || 0 : 0; } catch { return 0; }
}
function countRx(n: number) {
  try { localStorage.setItem(RX_DAY_KEY, JSON.stringify({ d: rxDay(), n: rxUsedToday() + n })); } catch { /* zasebno okno */ }
}

export const FORGE_BUNDLES: { rx: number; diamonds: number; badgeSl?: string; badgeEn?: string }[] = [
  { rx: 100, diamonds: 1 },
  { rx: 500, diamonds: 5 },
  { rx: 1000, diamonds: 10 },
];

export type RaxdevUnlockId =
  | 'extraPlot4'
  | 'extraPlot5'
  | 'goldenWateringCan'
  | 'weatherStudio'
  | 'royalAuroraPack';

export interface RaxdevUnlocksState {
  extraPlot4: boolean;
  extraPlot5: boolean;
  goldenWateringCan: boolean;
  weatherStudio: boolean;
  royalAuroraPack: boolean;
  grandDiamondClaimed: boolean;
}

export const DEFAULT_UNLOCKS: RaxdevUnlocksState = {
  extraPlot4: false,
  extraPlot5: false,
  goldenWateringCan: false,
  weatherStudio: false,
  royalAuroraPack: false,
  grandDiamondClaimed: false,
};

export interface DiamondItemMeta {
  id: RaxdevUnlockId | 'instantHarvest';
  diamonds: number;
  /** enkratna poraba se plača z RX */
  rx?: number;
  titleSl: string;
  titleEn: string;
  descSl: string;
  descEn: string;
  waitLabelSl: string;
  waitLabelEn: string;
}

export const DIAMOND_ITEMS: Record<RaxdevUnlockId | 'instantHarvest', DiamondItemMeta> = {
  instantHarvest: {
    id: 'instantHarvest',
    diamonds: 0,
    rx: 100,
    titleSl: 'Takojšnja žetev gredice',
    titleEn: 'Instant Garden Harvest',
    descSl: 'Preskoči preostali čas rasti in takoj poberi pridelek + mRX.',
    descEn: 'Skip remaining crop grow time and harvest immediately + mRX.',
    waitLabelSl: 'Počakaj (5–40 min)',
    waitLabelEn: 'Wait (5–40 min)',
  },
  extraPlot4: {
    id: 'extraPlot4',
    diamonds: 40,
    titleSl: '4. gredica na vrtičku',
    titleEn: '4th Garden Planter Slot',
    descSl: 'Trajno dodatno mesto za sajenje jagod, mete ali medenih cvetov.',
    descEn: 'Permanent extra planting slot for berries, mint, or honey blossoms.',
    waitLabelSl: 'Počakaj (St. 8 · ~3 dni)',
    waitLabelEn: 'Wait (Lvl 8 · ~3 days)',
  },
  extraPlot5: {
    id: 'extraPlot5',
    diamonds: 60,
    titleSl: '5. gredica na vrtičku',
    titleEn: '5th Garden Planter Slot',
    descSl: 'Največji zeliščni vrtiček s 5 gredicami hkrati.',
    descEn: 'Full 5-plot botanical garden growing simultaneously.',
    waitLabelSl: 'Počakaj (St. 14 · ~7 dni)',
    waitLabelEn: 'Wait (Lvl 14 · ~7 days)',
  },
  weatherStudio: {
    id: 'weatherStudio',
    diamonds: 50,
    titleSl: 'Čarobno vreme in letni časi',
    titleEn: 'Live Weather & Seasons Studio',
    descSl: 'Ročno preklapljanje med dežjem, pomladnimi cvetovi, jesenskim listjem in snegom kadarkoli.',
    descEn: 'Manually switch between rain, spring petals, autumn leaves, and snow anytime.',
    waitLabelSl: 'Počakaj (St. 10 ali 7 d niza)',
    waitLabelEn: 'Wait (Lvl 10 or 7d streak)',
  },
  goldenWateringCan: {
    id: 'goldenWateringCan',
    diamonds: 80,
    titleSl: 'Zlata zalivalka (2× rast)',
    titleEn: 'Golden Watering Can (2× Growth)',
    descSl: 'Trajna nadgradnja: vsi pridelki na vrtu rastejo dvakrat hitreje.',
    descEn: 'Permanent upgrade: every garden crop grows twice as fast.',
    waitLabelSl: 'Počakaj (St. 16 ali 14 d niza)',
    waitLabelEn: 'Wait (Lvl 16 or 14d streak)',
  },
  royalAuroraPack: {
    id: 'royalAuroraPack',
    diamonds: 120,
    titleSl: 'Severni sij avra & 18-slikovni album',
    titleEn: 'Aurora Heart Aura & 18-Photo Album',
    descSl: 'Posebna prelivajoča avra srca za Kalčka + razširjen Polaroid album (18 namesto 6 slik).',
    descEn: 'Exclusive shimmering Aurora heart glow for Kalček + 18-slot Polaroid album.',
    waitLabelSl: 'Počakaj (St. 20 ali 21 d niza)',
    waitLabelEn: 'Wait (Lvl 20 or 21d streak)',
  },
};

/** Trajni nakupi: ime izdelka v skupni tabeli rx_shop_items. Plačilo in lastništvo zapiše strežnik v Google račun (RXShop). */
export const SERVER_ITEMS: Record<RaxdevUnlockId, string> = {
  extraPlot4: 'plot4',
  extraPlot5: 'plot5',
  goldenWateringCan: 'golden_can',
  weatherStudio: 'weather_studio',
  royalAuroraPack: 'royal_aurora',
};

interface RXShopApp {
  owned: (item: string) => boolean;
  buy: (item: string) => Promise<string>;
  use?: (item: string) => Promise<string>;
  reward?: (key: string) => Promise<string>;
  used?: (item: string) => void;
  onChange: (f: () => void) => void;
}
function serverShop(): RXShopApp | null {
  const s = (window as unknown as { RXShop?: { app?: (id: string) => RXShopApp } }).RXShop;
  return s && s.app ? s.app('sproxi') : null;
}

export function isFeatureFreeUnlocked(id: RaxdevUnlockId, state: SproxiState): boolean {
  switch (id) {
    case 'extraPlot4':
      return state.level >= 8;
    case 'extraPlot5':
      return state.level >= 14;
    case 'weatherStudio':
      return state.level >= 10 || state.streakDays >= 7;
    case 'goldenWateringCan':
      return state.level >= 16 || state.streakDays >= 14;
    case 'royalAuroraPack':
      return state.level >= 20 || state.streakDays >= 21;
  }
}

export function isFeatureUnlocked(
  id: RaxdevUnlockId,
  unlocks: RaxdevUnlocksState,
  state: SproxiState,
): boolean {
  return unlocks[id] || isFeatureFreeUnlocked(id, state);
}

// ---- DYNAMIC KALČEK PERSONALITY SYSTEM ----
export type PersonalityId = 'curious' | 'scholar' | 'playful' | 'cuddly' | 'gourmet';

export interface PersonalityInfo {
  id: PersonalityId;
  titleSl: string;
  titleEn: string;
  bonusSl: string;
  bonusEn: string;
  quoteSl: string;
  quoteEn: string;
  category: 'all' | 'focus' | 'play' | 'pet' | 'food';
}

export const PERSONALITIES: Record<PersonalityId, PersonalityInfo> = {
  curious: {
    id: 'curious',
    titleSl: 'Radovednež',
    titleEn: 'Curious Sprout',
    bonusSl: 'Uravnotežen +5 % mRX pri vseh dejavnostih',
    bonusEn: 'Balanced +5% mRX across all activities',
    quoteSl: 'Vsak kotiček najine hiške skriva nekaj zanimivega!',
    quoteEn: 'Every corner of our cottage holds a tiny wonder!',
    category: 'all',
  },
  scholar: {
    id: 'scholar',
    titleSl: 'Mirni učenjak',
    titleEn: 'Calm Scholar',
    bonusSl: '+10 % mRX pri Fokus sejah',
    bonusEn: '+10% mRX on Focus sessions',
    quoteSl: 'Ko sva v fokusu, mi listki kar zapojejo od ponosa.',
    quoteEn: 'When we focus together, my little leaves beam with pride.',
    category: 'focus',
  },
  playful: {
    id: 'playful',
    titleSl: 'Igrivi skakač',
    titleEn: 'Playful Hopper',
    bonusSl: '+10 % mRX pri mini-igrah',
    bonusEn: '+10% mRX on Mini-Games',
    quoteSl: 'Še eno rundo lova na kapljice ali skoka med oblaki?',
    quoteEn: 'Up for another round of Dewdrop Catch or Cloud Hop?',
    category: 'play',
  },
  cuddly: {
    id: 'cuddly',
    titleSl: 'Zlati srček',
    titleEn: 'Cuddle Heart',
    bonusSl: '+10 % mRX pri božanju in beleženju počutja',
    bonusEn: '+10% mRX on petting & mood check-ins',
    quoteSl: 'Tvoje nežno čohanje je najboljša stvar dneva!',
    quoteEn: 'Your gentle head pats are the coziest part of my day!',
    category: 'pet',
  },
  gourmet: {
    id: 'gourmet',
    titleSl: 'Vrtni gurman',
    titleEn: 'Garden Gourmet',
    bonusSl: '+10 % mRX pri obrokih in žetvi vrtička',
    bonusEn: '+10% mRX on meals & garden harvests',
    quoteSl: 'Sveže jagode z vrta dišijo čisto drugače!',
    quoteEn: 'Fresh berries straight from our garden taste the sweetest!',
    category: 'food',
  },
};

export function computePersonality(state: SproxiState, totalHarvests: number): PersonalityInfo {
  const mealsCount = state.memoryEvents.filter((m) => m.type === 'fed').length;
  const scores: { id: PersonalityId; val: number }[] = [
    { id: 'scholar', val: Math.floor(state.weeklyStats.focusMinutes / 8) },
    { id: 'playful', val: state.weeklyStats.miniGamesPlayed * 2 },
    { id: 'cuddly', val: Math.floor(state.weeklyStats.petsCount / 3) },
    { id: 'gourmet', val: mealsCount + totalHarvests * 2 },
  ];
  scores.sort((a, b) => b.val - a.val);
  if (scores[0].val < 3) return PERSONALITIES.curious;
  return PERSONALITIES[scores[0].id];
}

// ---- STORAGE HELPERS ----
export function loadMrx(): number {
  try {
    const raw = window.localStorage.getItem(MRX_STORAGE_KEY);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveMrx(val: number): void {
  try {
    window.localStorage.setItem(MRX_STORAGE_KEY, String(Math.max(0, Math.floor(val))));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadUnlocks(): RaxdevUnlocksState {
  try {
    const raw = window.localStorage.getItem(RAXDEV_UNLOCKS_KEY);
    if (!raw) return { ...DEFAULT_UNLOCKS };
    const parsed = JSON.parse(raw) as Partial<RaxdevUnlocksState>;
    return { ...DEFAULT_UNLOCKS, ...parsed };
  } catch {
    return { ...DEFAULT_UNLOCKS };
  }
}

export function saveUnlocks(next: RaxdevUnlocksState): void {
  try {
    window.localStorage.setItem(RAXDEV_UNLOCKS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatRaxdevBar(mrx: number, rx: number, diamonds: number, bridgeReady: boolean): string {
  const mrxStr = mrx.toLocaleString('sl-SI');
  if (!bridgeReady) {
    return `${mrxStr} mRX`; // RX in 💎 se pokažeta, ko se poveže RAXDEV denarnica
  }
  return `${mrxStr} mRX · ${rx} RX · ${diamonds} 💎`;
}

// ---- RXCLOUD INIT HELPER ----
let rxCloudInitialized = false;

interface CloudSaveInfo {
  onboarded?: boolean;
  language?: string;
  name?: string;
  level?: number;
  streakDays?: number;
}
function readCloudSave(snap: Record<string, string> | null): CloudSaveInfo | null {
  try {
    const raw = snap ? snap['sproxi_save_v2'] : window.localStorage.getItem('sproxi_save_v2');
    return raw ? (JSON.parse(raw) as CloudSaveInfo) : null;
  } catch {
    return null;
  }
}
export function initRXCloudOnce(): void {
  if (rxCloudInitialized || typeof window === 'undefined') return;
  const tryInit = () => {
    if (rxCloudInitialized) return true;
    const mountEl = document.querySelector('#rx-login');
    if (window.RXCloud && typeof window.RXCloud.init === 'function' && mountEl) {
      rxCloudInitialized = true;
      try {
        window.RXCloud.init({
          app: 'sproxi',
          keys: RAXDEV_CLOUD_KEYS,
          mount: '#rx-login',
          compact: true,
          lang: readCloudSave(null)?.language === 'en' ? 'en' : 'sl',
          every: 60,
          // Sveža igra (pred uvodnim oknom) ne sme povoziti napredka v oblaku.
          isEmpty: (o: Record<string, string>) => !readCloudSave(o)?.onboarded,
          describe: (o: Record<string, string>) => {
            const s = readCloudSave(o);
            if (!s) return '';
            return s.language === 'en'
              ? `${s.name} · level ${s.level} · ${s.streakDays} d streak`
              : `${s.name} · stopnja ${s.level} · niz ${s.streakDays} d`;
          },
        });
      } catch {
        // Ignore external init errors gracefully
      }
      return true;
    }
    return false;
  };

  if (tryInit()) return;
  let attempts = 0;
  const timer = window.setInterval(() => {
    attempts += 1;
    if (tryInit() || attempts > 40) {
      window.clearInterval(timer);
    }
  }, 250);
}

// ---- REACT HOOK FOR RAXDEV_BRIDGE + LOCAL mRX ----
export interface UseRaxdevWalletResult {
  mrx: number;
  rxCoins: number;
  raxDiamonds: number;
  rxLeftToday: number | null;
  bridgeReady: boolean;
  busy: boolean;
  unlocks: RaxdevUnlocksState;
  addMrx: (amount: number) => void;
  convertMrxToRx: (rxAmount: number, lang: Language) => Promise<{ ok: boolean; message: string }>;
  forgeRxToDiamonds: (
    rxCost: number,
    diamonds: number,
    lang: Language,
  ) => Promise<{ ok: boolean; message: string }>;
  spendDiamonds: (
    item: string,
    onSuccess: () => void,
    lang: Language,
  ) => Promise<{ ok: boolean; insufficient?: boolean; signIn?: boolean; message: string }>;
  buyUnlock: (id: RaxdevUnlockId, lang: Language) => Promise<{ ok: boolean; insufficient?: boolean; signIn?: boolean; message: string }>;
  markUnlock: (id: RaxdevUnlockId) => void;
  claimGrandDiamond: (lang: Language) => Promise<{ ok: boolean; message: string }>;
}

export function useRaxdevWallet(): UseRaxdevWalletResult {
  const [mrx, setMrx] = useState<number>(() => loadMrx());
  const [unlocks, setUnlocks] = useState<RaxdevUnlocksState>(() => loadUnlocks());
  const [bridgeReady, setBridgeReady] = useState<boolean>(
    () => typeof window !== 'undefined' && !!window.RAXDEV_BRIDGE,
  );
  const [rxCoins, setRxCoins] = useState<number>(0);
  const [raxDiamonds, setRaxDiamonds] = useState<number>(0);
  const [rxLeftToday, setRxLeftToday] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);
  const mrxRef = useRef(mrx);
  mrxRef.current = mrx;

  const syncFromBridge = useCallback(() => {
    const b = window.RAXDEV_BRIDGE;
    if (!b) return;
    try {
      const st = b.getState?.() ?? {};
      setRxCoins(Math.max(0, Math.floor(Number(st.rxCoins ?? 0))));
      setRaxDiamonds(Math.max(0, Math.floor(Number(st.raxDiamonds ?? 0))));
      const limits = b.getWalletLimits?.();
      setRxLeftToday(Math.max(0, Math.min(Number(limits?.rxLeftToday ?? MAX_RX_PER_DAY), MAX_RX_PER_DAY - rxUsedToday())));
    } catch {
      // Keep previous safe values
    }
  }, []);

  // Poll for window.RAXDEV_BRIDGE (it loads asynchronously via deferred script) and subscribe
  useEffect(() => {
    let unsub: (() => void) | void;
    let pollId: number | null = null;

    const attach = () => {
      const b = window.RAXDEV_BRIDGE;
      if (!b) return false;
      setBridgeReady(true);
      syncFromBridge();
      if (typeof b.subscribe === 'function') {
        unsub = b.subscribe(() => {
          syncFromBridge();
        });
      }
      return true;
    };

    if (!attach()) {
      pollId = window.setInterval(() => {
        if (attach() && pollId !== null) {
          window.clearInterval(pollId);
          pollId = null;
        }
      }, 300);
    }

    return () => {
      if (pollId !== null) window.clearInterval(pollId);
      if (typeof unsub === 'function') unsub();
    };
  }, [syncFromBridge]);

  const addMrx = useCallback((amount: number) => {
    const delta = Math.max(0, Math.round(amount));
    if (delta <= 0) return;
    window.RXCloud?.progress?.();
    setMrx((prev) => {
      const next = prev + delta;
      saveMrx(next);
      return next;
    });
  }, []);

  const markUnlock = useCallback((id: RaxdevUnlockId) => {
    setUnlocks((prev) => {
      if (prev[id]) return prev;
      const next = { ...prev, [id]: true };
      saveUnlocks(next);
      return next;
    });
  }, []);

  // Kar je kupljeno v Google računu, velja na vsaki napravi.
  useEffect(() => {
    const shop = serverShop();
    if (!shop) return;
    const pull = () => (Object.keys(SERVER_ITEMS) as RaxdevUnlockId[]).forEach((id) => { if (shop.owned(SERVER_ITEMS[id])) markUnlock(id); });
    pull();
    shop.onChange(pull);
  }, [markUnlock]);

  const buyUnlock = useCallback(
    async (id: RaxdevUnlockId, lang: Language): Promise<{ ok: boolean; insufficient?: boolean; signIn?: boolean; message: string }> => {
      const sl = lang === 'sl';
      const shop = serverShop();
      if (!shop) return { ok: false, message: sl ? 'Trgovina se ni naložila. Osveži stran in poskusi znova.' : 'The shop did not load. Refresh the page and try again.' };
      if (busyRef.current) return { ok: false, message: '' };
      busyRef.current = true;
      setBusy(true);
      try {
        const r = await shop.buy(SERVER_ITEMS[id]);
        if (r === 'bought' || r === 'owned') {
          markUnlock(id);
          syncFromBridge();
          return { ok: true, message: sl ? 'Tvoje za vedno, shranjeno v Google računu!' : 'Yours for good, saved to your Google account!' };
        }
        if (r === 'insufficient') return { ok: false, insufficient: true, message: '' };
        if (r === 'signin') return { ok: false, signIn: true, message: sl ? 'Najprej se prijavi z Google, da nakup ostane tvoj za vedno.' : 'Sign in with Google first, so the purchase stays yours for good.' };
        return { ok: false, message: sl ? 'Nakup ni potrjen. Poskusi znova, dvakrat ne plačaš nikoli.' : 'The purchase is not confirmed. Try again, you never pay twice.' };
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [markUnlock, syncFromBridge],
  );

  const convertMrxToRx = useCallback(
    async (rxAmount: number, lang: Language): Promise<{ ok: boolean; message: string }> => {
      const sl = lang === 'sl';
      const bridge = window.RAXDEV_BRIDGE;
      if (!bridge) {
        return {
          ok: false,
          message: sl ? 'RAXDEV denarnica se še nalaga.' : 'RAXDEV wallet is still connecting.',
        };
      }
      if (busyRef.current) return { ok: false, message: '' };
      const count = Math.floor(rxAmount);
      if (count <= 0) return { ok: false, message: '' };

      // Check daily RX limit via bridge.getWalletLimits()?.rxLeftToday (null = unlimited)
      const limits = bridge.getWalletLimits?.();
      const leftToday = Math.min(limits?.rxLeftToday ?? MAX_RX_PER_DAY, MAX_RX_PER_DAY - rxUsedToday());
      if (leftToday !== null && count > leftToday) {
        return {
          ok: false,
          message: sl
            ? `Dnevna omejitev: danes lahko zaslužiš še ${leftToday} RX.`
            : `Daily limit: you can earn ${leftToday} more RX today.`,
        };
      }

      const neededMrx = count * MRX_PER_RX;
      if (mrxRef.current < neededMrx) {
        return {
          ok: false,
          message: sl
            ? `Potrebuješ vsaj ${neededMrx.toLocaleString('sl-SI')} mRX.`
            : `You need at least ${neededMrx.toLocaleString('en-US')} mRX.`,
        };
      }

      busyRef.current = true;
      setBusy(true);
      try {
        // Deduct own mRX first and save immediately to localStorage
        const nextMrx = mrxRef.current - neededMrx;
        mrxRef.current = nextMrx;
        setMrx(nextMrx);
        saveMrx(nextMrx);

        await Promise.resolve(bridge.addDelta({ rxCoins: count }));
        countRx(count);
        syncFromBridge();
        return {
          ok: true,
          message: sl
            ? `Menjava uspešna: -${neededMrx.toLocaleString('sl-SI')} mRX → +${count} RX!`
            : `Exchanged: -${neededMrx.toLocaleString('en-US')} mRX → +${count} RX!`,
        };
      } catch {
        // Refund local mRX if bridge rejected
        const restored = mrxRef.current + neededMrx;
        mrxRef.current = restored;
        setMrx(restored);
        saveMrx(restored);
        return {
          ok: false,
          message: sl ? 'Menjava ni uspela. Poskusi znova.' : 'Exchange failed. Please try again.',
        };
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [syncFromBridge],
  );

  const forgeRxToDiamonds = useCallback(
    async (
      rxCost: number,
      diamonds: number,
      lang: Language,
    ): Promise<{ ok: boolean; message: string }> => {
      const sl = lang === 'sl';
      const bridge = window.RAXDEV_BRIDGE;
      if (!bridge) {
        return {
          ok: false,
          message: sl ? 'RAXDEV denarnica se še nalaga.' : 'RAXDEV wallet is still connecting.',
        };
      }
      if (busyRef.current) return { ok: false, message: '' };

      const validBundle = FORGE_BUNDLES.some((b) => b.rx === rxCost && b.diamonds === diamonds);
      if (!validBundle) return { ok: false, message: '' };

      const currentRx = Number(bridge.getState?.()?.rxCoins ?? 0);
      if (currentRx < rxCost) {
        return {
          ok: false,
          message: sl
            ? `Potrebuješ vsaj ${rxCost} RX za ${diamonds} 💎.`
            : `You need at least ${rxCost} RX for ${diamonds} 💎.`,
        };
      }

      busyRef.current = true;
      setBusy(true);
      try {
        // ONLY call recordForge(rx, diamonds) — it handles deducting RX and adding diamonds
        await Promise.resolve(bridge.recordForge(rxCost, diamonds));
        syncFromBridge();
        return {
          ok: true,
          message: sl
            ? `Skovano: -${rxCost} RX → +${diamonds} 💎!`
            : `Forged: -${rxCost} RX → +${diamonds} 💎!`,
        };
      } catch {
        return {
          ok: false,
          message: sl ? 'Kovanje ni uspelo. Poskusi znova.' : 'Forging failed. Please try again.',
        };
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [syncFromBridge],
  );

  /** Enkratna poraba: strežnik odšteje v enem koraku. Če povezava pade, se isti nakup nikoli ne plača dvakrat. */
  const spendDiamonds = useCallback(
    async (item: string, onSuccess: () => void, lang: Language): Promise<{ ok: boolean; insufficient?: boolean; signIn?: boolean; message: string }> => {
      const sl = lang === 'sl';
      const shop = serverShop();
      if (!shop?.use || !shop.used) return { ok: false, message: sl ? 'Trgovina se ni naložila. Osveži stran in poskusi znova.' : 'The shop did not load. Refresh the page and try again.' };
      if (busyRef.current) return { ok: false, message: '' };
      busyRef.current = true;
      setBusy(true);
      try {
        const r = await shop.use(item);
        if (r === 'spent') {
          onSuccess();
          shop.used(item);
          syncFromBridge();
          return { ok: true, message: sl ? 'Opravljeno!' : 'Done!' };
        }
        if (r === 'insufficient') return { ok: false, insufficient: true, message: '' };
        if (r === 'signin') return { ok: false, signIn: true, message: sl ? 'Prijavi se z Google, da lahko uporabiš diamante.' : 'Sign in with Google to use your diamonds.' };
        return { ok: false, message: sl ? 'Nakup ni potrjen. Poskusi znova, dvakrat ne plačaš nikoli.' : 'The purchase is not confirmed. Try again, you never pay twice.' };
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [syncFromBridge],
  );

  // One-time grand achievement (+10 💎 max, never for normal gameplay)
  const claimGrandDiamond = useCallback(
    async (lang: Language): Promise<{ ok: boolean; message: string }> => {
      const sl = lang === 'sl';
      if (unlocks.grandDiamondClaimed) {
        return { ok: false, message: sl ? 'Že prevzeto.' : 'Already claimed.' };
      }
      const bridge = window.RAXDEV_BRIDGE;
      if (!bridge) {
        return {
          ok: false,
          message: sl ? 'RAXDEV denarnica se še nalaga.' : 'RAXDEV wallet is still connecting.',
        };
      }
      if (busyRef.current) return { ok: false, message: '' };

      busyRef.current = true;
      setBusy(true);
      try {
        // znesek in enkratnost drži strežnik (rx_reward)
        const r = (await serverShop()?.reward?.('odrasel')) ?? 'error';
        if (r === 'signin') return { ok: false, message: sl ? 'Prijavi se z Google, da dobiš diamante.' : 'Sign in with Google to get your diamonds.' };
        if (r !== 'given' && r !== 'already') return { ok: false, message: sl ? 'Prevzem ni uspel. Poskusi znova.' : 'Claim failed. Please try again.' };
        const next = { ...unlocks, grandDiamondClaimed: true };
        saveUnlocks(next);
        setUnlocks(next);
        syncFromBridge();
        return {
          ok: true,
          message: sl
            ? 'Veliki enkratni dosežek! Prejel si +10 💎!'
            : 'Grand one-time milestone! You received +10 💎!',
        };
      } catch {
        return {
          ok: false,
          message: sl ? 'Prevzem ni uspel.' : 'Claim failed.',
        };
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [syncFromBridge, unlocks],
  );

  return {
    mrx,
    rxCoins,
    raxDiamonds,
    rxLeftToday,
    bridgeReady,
    busy,
    unlocks,
    addMrx,
    convertMrxToRx,
    forgeRxToDiamonds,
    spendDiamonds,
    buyUnlock,
    markUnlock,
    claimGrandDiamond,
  };
}
