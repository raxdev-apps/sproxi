import { Zn } from './components/Zn';
import React, { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Bath,
  BedDouble,
  BookOpen,
  Box,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Coins,
  Download,
  Flame,
  Footprints,
  Gamepad2,
  Globe,
  Hand,
  Headphones,
  HeartHandshake,
  Home,
  Images,
  Menu,
  Moon,
  Music,
  RotateCcw,
  Settings,
  Sparkles,
  Sprout,
  Sun,
  Sunrise,
  Sunset,
  Trees,
  Utensils,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { CareShopDrawer } from './components/CareShopDrawer';
import { FeedDrawer } from './components/FeedDrawer';
import { FocusDrawer } from './components/FocusDrawer';
import { GardenDrawer, type WeatherMode } from './components/GardenDrawer';
import { HabitsMoodDrawer } from './components/HabitsMoodDrawer';
import { HdGalleryDrawer } from './components/HdGalleryDrawer';
import { HdPixarStage, type HdPixarStageHandle } from './components/HdPixarStage';
import { JournalDrawer } from './components/JournalDrawer';
import { LineageDrawer } from './components/LineageDrawer';
import { MiniGamesDrawer } from './components/MiniGamesDrawer';
import { OnboardingModal } from './components/OnboardingModal';
import { PhotoBoothDrawer } from './components/PhotoBoothDrawer';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import {
  RaxdevExchangeModal,
  type PendingDiamondSpend,
} from './components/RaxdevExchangeModal';
import { SettingsDevDrawer } from './components/SettingsDevDrawer';
import { StudioWorkbench } from './components/StudioWorkbench';
import { xpRequired } from './core/catalog';
import { computeEmotion, getSpeechBubble, isNearBedtime } from './core/emotionEngine';
import {
  consumePantryItem,
  harvestPlot,
  loadGardenState,
  plantCropOnPlot,
  saveGardenState,
  waterPlot,
  type CropId,
  type GardenState,
} from './core/garden';
import { ROOM_ORDER } from './core/hdAssets';
import { getT } from './core/i18n';
import {
  computePersonality,
  formatRaxdevBar,
  initRXCloudOnce,
  isFeatureUnlocked,
  RX_ECONOMY_HINT_KEY,
  useRaxdevWallet,
} from './core/raxdevBridge';
import { openAssistant, tuckAssistantOnPhone } from './core/assistant';
import {
  AMBIENT_SOUND_ORDER,
  soundEngine,
  type AmbientSoundId,
} from './core/soundEngine';
import {
  advanceToNextStage,
  applyFood,
  applyOnboarding,
  buyOrEquipCosmetic,
  claimDailyRitual,
  claimMilestoneBadge,
  createDefaultState,
  createGiftSeedCode,
  grantXpAndCoins,
  loadSavedState,
  logMoodEntry,
  mergeWithDefaultState,
  parseSeedCode,
  pushMemory,
  recordMiniGameResult,
  saveStateDebounced,
  touchActiveStreak,
  trackDailyRitual,
  visitRoom,
  wakeFromHibernation,
} from './core/state';
import { clampStat, simulateElapsedTime, toDateKey } from './core/timeSim';
import type {
  BadgeId,
  ContinentId,
  DailyRitualId,
  EmotionId,
  FoodId,
  GameMode,
  MiniGameId,
  MoodValue,
  ReactionType,
  RoomId,
  SproxiState,
  StageId,
  TouchZone,
} from './core/types';
import {
  SproxiStage,
  type RoomMood,
  type RoomMoodSetting,
  type SproxiStageHandle,
} from './three/SproxiStage';
import {
  loadDesignConfig,
  saveDesignConfig,
  type CharacterAction,
  type CharacterDesignConfig,
  type StudioBackdropMode,
} from './three/studioTypes';

function detectLocalRoomMood(nowMs: number): RoomMood {
  const h = new Date(nowMs).getHours();
  if (h >= 6 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'day';
  if (h >= 17 && h < 21) return 'golden';
  return 'night';
}

const MOOD_CYCLE: RoomMoodSetting[] = ['day', 'morning', 'golden', 'night', 'auto'];

type ActiveDrawer =
  | null
  | 'feed'
  | 'play'
  | 'focus'
  | 'habits'
  | 'mood'
  | 'care'
  | 'garden'
  | 'photo'
  | 'journal'
  | 'lineage'
  | 'hdGallery'
  | 'settings';

export default function App() {
  const [state, setState] = useState<SproxiState>(() => createDefaultState());
  const [loaded, setLoaded] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [roomMoodSetting, setRoomMoodSetting] = useState<RoomMoodSetting>('day');
  const [roomPickerOpen, setRoomPickerOpen] = useState(false);
  const [ambientSound, setAmbientSound] = useState<AmbientSoundId>('off');
  const [ambientPickerOpen, setAmbientPickerOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('clear');
  const [auroraActive, setAuroraActive] = useState(false);
  const [garden, setGarden] = useState<GardenState>(() => loadGardenState());
  const [raxModal, setRaxModal] = useState<{
    mode: 'exchange' | 'insufficient' | 'confirm';
    pendingSpend?: PendingDiamondSpend | null;
  } | null>(null);
  const [showEconomyHint, setShowEconomyHint] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(RX_ECONOMY_HINT_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const dismissEconomyHint = useCallback(() => {
    try {
      window.localStorage.setItem(RX_ECONOMY_HINT_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    window.setTimeout(() => setShowEconomyHint(false), 0);
  }, []);
  const [devMode, setDevMode] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('dev');
      if (q === '1' || q === 'true') {
        window.localStorage.setItem('sproxi_dev_mode_v1', '1');
        return true;
      }
      if (q === '0' || q === 'false') {
        window.localStorage.removeItem('sproxi_dev_mode_v1');
        return false;
      }
      return window.localStorage.getItem('sproxi_dev_mode_v1') === '1';
    } catch {
      return false;
    }
  });
  const secretDevTapRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });
  const wallet = useRaxdevWallet();
  const [designConfig, setDesignConfig] = useState<CharacterDesignConfig>(() => loadDesignConfig());
  const [renderMode, setRenderMode] = useState<'hd' | '3d'>('hd');
  const [hasCustomGlb, setHasCustomGlb] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [kalcekV4Open, setKalcekV4Open] = useState(false);
  const [studioBackdrop, setStudioBackdrop] = useState<StudioBackdropMode>('studio_grid');
  const [turntable, setTurntable] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(Date.now());

  const stageRef = useRef<SproxiStageHandle | null>(null);
  const hdStageRef = useRef<HdPixarStageHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pendingGlbRef = useRef<{ buffer: ArrayBuffer; name: string } | null>(null);

  const playStageReaction = useCallback((reaction: ReactionType, detail?: string) => {
    hdStageRef.current?.playReaction(reaction, detail);
    stageRef.current?.playReaction(reaction);
  }, []);

  useEffect(() => {
    saveDesignConfig(designConfig);
  }, [designConfig]);

  useEffect(() => {
    saveGardenState(garden);
  }, [garden]);

  // Mount RAXDEV Cloud login badge once #rx-login exists in DOM
  useEffect(() => {
    initRXCloudOnce();
  }, []);

  // Na telefonu je RXDEV1 v meniju, ne čez spodnje gumbe
  useEffect(() => tuckAssistantOnPhone(), []);

  const personality = useMemo(
    () => computePersonality(state, garden.totalHarvests),
    [state, garden.totalHarvests],
  );

  const earnMrx = useCallback(
    (baseAmount: number, category: 'focus' | 'play' | 'pet' | 'food' | 'general') => {
      let mult = 1;
      if (personality.category === 'all') mult = 1.05;
      else if (personality.category === category) mult = 1.1;
      wallet.addMrx(Math.round(baseAmount * mult));
    },
    [personality.category, wallet],
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  const enableDevMode = useCallback(() => {
    setDevMode(true);
    try {
      window.localStorage.setItem('sproxi_dev_mode_v1', '1');
    } catch {
      // Ignore storage errors
    }
    soundEngine.play('happy');
    showToast(state.language === 'sl' ? 'Developer Mode vklopljen' : 'Developer Mode enabled');
  }, [showToast, state.language]);

  const disableDevMode = useCallback(() => {
    setDevMode(false);
    setStudioOpen(false);
    try {
      window.localStorage.removeItem('sproxi_dev_mode_v1');
    } catch {
      // Ignore storage errors
    }
    soundEngine.play('tap');
    showToast(state.language === 'sl' ? 'Developer Mode izklopljen' : 'Developer Mode disabled');
  }, [showToast, state.language]);

  const handleSecretLevelTap = useCallback(() => {
    const now = Date.now();
    if (now - secretDevTapRef.current.last > 1800) {
      secretDevTapRef.current.count = 1;
    } else {
      secretDevTapRef.current.count += 1;
    }
    secretDevTapRef.current.last = now;
    if (secretDevTapRef.current.count >= 5) {
      secretDevTapRef.current.count = 0;
      if (devMode) {
        disableDevMode();
      } else {
        enableDevMode();
      }
    }
  }, [devMode, disableDevMode, enableDevMode]);

  const loadedStateRef = useRef<SproxiState | null>(null);

  // Load saved state from IndexedDB / localStorage on mount
  useEffect(() => {
    let mounted = true;
    loadSavedState().then((saved) => {
      if (!mounted) return;
      loadedStateRef.current = saved;
      setState(saved);
      soundEngine.setMuted(saved.muted);
      setLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Debounced auto-save whenever state changes after initial load
  useEffect(() => {
    if (!loaded) return;
    // Samo odprtje igre ni sprememba: tako oblak na drugi napravi ne vpraša, kateri napredek obdržati.
    if (state === loadedStateRef.current) return;
    saveStateDebounced(state);
    soundEngine.setMuted(state.muted);
  }, [state, loaded]);

  // Real-time simulation & focus timestamp tick every 5 seconds (and 1s during active focus)
  useEffect(() => {
    if (!loaded) return;
    const interval = state.focus.active ? 1000 : 15000;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      setState((prev) => {
        const prevSick = prev.sick;
        let next = simulateElapsedTime(prev, now);
        if (prevSick && !next.sick) {
          soundEngine.play('happy');
          showToast(getT(next.language).toasts.coldCured);
        }
        // Check focus completion via real timestamp
        if (next.focus.active && next.focus.endAt && now >= next.focus.endAt) {
          const mins = next.focus.minutes || 25;
          const coinsEarned = Math.max(8, Math.round(mins * 1.4));
          const xpEarned = Math.max(15, Math.round(mins * 2.4));
          const base: SproxiState = trackDailyRitual(
            {
              ...next,
              focus: { ...next.focus, active: false, startedAt: null, endAt: null },
              proudUntil: now + 1000 * 60 * 30,
              joy: clampStat(next.joy + 15),
              weeklyStats: {
                ...next.weeklyStats,
                focusMinutes: next.weeklyStats.focusMinutes + mins,
              },
              memoryEvents: pushMemory(next, 'focus_done', `${mins}m`, now),
            },
            'activity',
            now,
          );
          const res = grantXpAndCoins(touchActiveStreak(base, now), xpEarned, coinsEarned, now);
          next = res.state;
          earnMrx(Math.max(120, Math.round(mins * 26)), 'focus');
          soundEngine.play('focusDone');
          playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
          showToast(getT(next.language).focus.completedToast(coinsEarned, xpEarned));
        }
        return next;
      });
    }, interval);
    return () => window.clearInterval(id);
  }, [loaded, state.focus.active, showToast]);

  // Keyboard shortcut 'H' for Zen / Hide Dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !activeDrawer &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDrawer]);

  const t = getT(state.language);
  const emotion = useMemo(() => computeEmotion(state, nowTick), [state, nowTick]);
  const speech = useMemo(
    () => getSpeechBubble(state, emotion, state.language, nowTick),
    [state, emotion, nowTick],
  );
  const accessories = useMemo(
    () => ({
      hat: state.equippedCosmetics.hat,
      glasses: state.equippedCosmetics.glasses,
      neck: state.equippedCosmetics.neck,
      heartColorId: state.equippedCosmetics.heartColor,
      focusHeadphones: state.focus.active,
      sleepCap: state.asleep || isNearBedtime(state, nowTick),
    }),
    [state, nowTick],
  );

  // ---- INTERACTION HANDLERS ----

  const handleTouchZone = useCallback(
    (zone: TouchZone) => {
      const now = Date.now();
      setState((prev) => {
        // Egg stage: tapping warms and hatches the egg into Baby (Lvl 1)!
        if (prev.stage === 'egg') {
          soundEngine.play('tap');
          playStageReaction('pet');
          const res = grantXpAndCoins(prev, 14, 5, now);
          if (res.evolvedTo) {
            soundEngine.play('levelUp');
            playStageReaction('evolve');
          }
          return res.state;
        }

        // Hibernation step 4: hug by tapping heart or head
        if (prev.hibernating) {
          soundEngine.play('happy');
          playStageReaction('comfort');
          const nextRec = { ...prev.hibernationRecovery, hug: true };
          let next: SproxiState = { ...prev, hibernationRecovery: nextRec };
          if (nextRec.remedy && nextRec.warmMeal && nextRec.bath && nextRec.hug) {
            next = wakeFromHibernation(next, now);
            soundEngine.play('levelUp');
            showToast(getT(prev.language).toasts.hibernationWake);
          }
          return next;
        }

        const currEm = computeEmotion(prev, now);
        const wasCryingOrSad = currEm === 'crying' || currEm === 'sad';

        if (prev.asleep) {
          soundEngine.play('sleep');
          playStageReaction('pet');
          return prev;
        }

        soundEngine.play(wasCryingOrSad ? 'happy' : zone === 'heart' ? 'happy' : 'tap');
        playStageReaction(wasCryingOrSad ? 'comfort' : 'pet');

        const joyBoost = zone === 'heart' ? 8 : zone === 'head' ? 6 : 5;
        const base: SproxiState = trackDailyRitual(
          {
            ...prev,
            joy: clampStat(prev.joy + (wasCryingOrSad ? 16 : joyBoost)),
            curiousUntil: zone === 'sprout' ? now + 8000 : prev.curiousUntil,
            weeklyStats: {
              ...prev.weeklyStats,
              petsCount: prev.weeklyStats.petsCount + 1,
            },
            memoryEvents: pushMemory(prev, wasCryingOrSad ? 'comforted' : 'petted', zone, now),
          },
          'pet',
          now,
        );
        const res = grantXpAndCoins(base, 3, 1, now);
        earnMrx(15, 'pet');
        if (res.leveledUp) {
          soundEngine.play('levelUp');
          playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
        }
        return res.state;
      });
    },
    [earnMrx, playStageReaction, showToast],
  );

  const handleRubCombo = useCallback(() => {
    const now = Date.now();
    soundEngine.play('happy');
    earnMrx(35, 'pet');
    setState((prev) => {
      if (prev.asleep) return prev;
      const base: SproxiState = trackDailyRitual(
        {
          ...prev,
          joy: clampStat(prev.joy + 12),
          weeklyStats: {
            ...prev.weeklyStats,
            petsCount: prev.weeklyStats.petsCount + 1,
          },
          memoryEvents: pushMemory(prev, 'petted', 'rub_combo', now),
        },
        'pet',
        now,
      );
      const res = grantXpAndCoins(touchActiveStreak(base, now), 8, 3, now);
      if (res.leveledUp) {
        soundEngine.play('levelUp');
        playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
      }
      return res.state;
    });
  }, [playStageReaction]);

  const handleBubblePop = useCallback(() => {
    soundEngine.play('bubblePop');
    setState((prev) => ({
      ...prev,
      coins: prev.coins + 1,
      joy: clampStat(prev.joy + 1),
    }));
  }, []);

  const handleSelectRoom = useCallback((roomId: RoomId) => {
    soundEngine.play('tap');
    setRoomPickerOpen(false);
    setState((prev) => visitRoom(prev, roomId));
  }, []);

  const handleToggleAutoRoom = useCallback(() => {
    soundEngine.play('tap');
    setState((prev) => ({ ...prev, autoRoomSwitch: !prev.autoRoomSwitch }));
  }, []);

  const handleSelectAmbient = useCallback((mode: AmbientSoundId) => {
    if (mode !== 'off') {
      soundEngine.setMuted(false);
      setState((prev) => (prev.muted ? { ...prev, muted: false } : prev));
    }
    soundEngine.setAmbient(mode);
    soundEngine.play('tap');
    setAmbientSound(mode);
  }, []);

  const handleClaimRitual = useCallback(
    (ritualId: DailyRitualId) => {
      const now = Date.now();
      setState((prev) => {
        const res = claimDailyRitual(prev, ritualId, now);
        if (!res.claimed) return prev;
        earnMrx(200, 'general');
        soundEngine.play(res.leveledUp ? 'levelUp' : 'coin');
        playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
        showToast(getT(prev.language).rituals.claimedToast(res.coins, res.xp));
        return res.state;
      });
    },
    [earnMrx, playStageReaction, showToast],
  );

  const handleClaimBadge = useCallback(
    (badgeId: BadgeId) => {
      const now = Date.now();
      setState((prev) => {
        const res = claimMilestoneBadge(prev, badgeId, now);
        if (!res.claimed) return prev;
        earnMrx(250, 'general');
        soundEngine.play(res.leveledUp ? 'levelUp' : 'coin');
        playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
        showToast(getT(prev.language).journal.badgeClaimedToast(res.coins, res.xp));
        return res.state;
      });
    },
    [earnMrx, playStageReaction, showToast],
  );

  const handleRequestDiamondSpend = useCallback(
    (spend: PendingDiamondSpend) => {
      if (!wallet.bridgeReady) {
        soundEngine.play('miss');
        showToast(
          state.language === 'sl'
            ? 'RAXDEV denarnica se še nalaga.'
            : 'RAXDEV wallet is still connecting.',
        );
        return;
      }
      if (spend.rx ? wallet.rxCoins < spend.rx : wallet.raxDiamonds < spend.diamonds) {
        soundEngine.play('miss');
        setRaxModal({ mode: 'insufficient', pendingSpend: spend });
      } else {
        soundEngine.play('tap');
        setRaxModal({ mode: 'confirm', pendingSpend: spend });
      }
    },
    [showToast, state.language, wallet.bridgeReady, wallet.raxDiamonds],
  );

  const handlePlantCrop = useCallback(
    (plotIndex: number, cropId: CropId) => {
      const hasGoldenCan = isFeatureUnlocked('goldenWateringCan', wallet.unlocks, state);
      soundEngine.play('tap');
      setGarden((prev) => plantCropOnPlot(prev, plotIndex, cropId, hasGoldenCan, Date.now()));
    },
    [state, wallet.unlocks],
  );

  const handleWaterPlot = useCallback(
    (plotIndex: number) => {
      setGarden((prev) => {
        const res = waterPlot(prev, plotIndex, Date.now());
        if (res.wateredNow) {
          soundEngine.play('bubblePop');
          earnMrx(25, 'food');
        }
        return res.garden;
      });
    },
    [earnMrx],
  );

  const handleHarvestPlot = useCallback(
    (plotIndex: number, instant = false) => {
      setGarden((prev) => {
        const res = harvestPlot(prev, plotIndex, instant, Date.now());
        if (!res.harvested) return prev;
        soundEngine.play('star');
        playStageReaction('pet');
        earnMrx(res.harvested.mrxReward, 'food');
        showToast(
          state.language === 'sl'
            ? `Pobrano: ${res.harvested.emoji} ${res.harvested.nameSl} (+${res.harvested.mrxReward} mRX)!`
            : `Harvested: ${res.harvested.emoji} ${res.harvested.nameEn} (+${res.harvested.mrxReward} mRX)!`,
        );
        return res.garden;
      });
    },
    [earnMrx, playStageReaction, showToast, state.language],
  );

  const handleFeedFromPantry = useCallback(
    (foodId: FoodId) => {
      const now = Date.now();
      let consumedOk = false;
      setGarden((prev) => {
        const res = consumePantryItem(prev, foodId);
        consumedOk = res.consumed;
        return res.garden;
      });
      if (!consumedOk) return;
      soundEngine.play('eat');
      playStageReaction('eat', foodId);
      earnMrx(55, 'food');
      setState((prev) => {
        const bonus = foodId === 'golden_nectar' ? 45 : foodId === 'fruit_bowl' ? 30 : 20;
        const base: SproxiState = trackDailyRitual(
          {
            ...prev,
            hunger: clampStat(prev.hunger + bonus),
            joy: clampStat(prev.joy + 12),
            energy: clampStat(prev.energy + (foodId === 'golden_nectar' ? 18 : 6)),
            memoryEvents: pushMemory(prev, 'fed', foodId, now),
          },
          'feed',
          now,
        );
        const granted = grantXpAndCoins(touchActiveStreak(base, now), 14, 0, now);
        return prev.autoRoomSwitch ? visitRoom(granted.state, 'kitchen') : granted.state;
      });
    },
    [earnMrx, playStageReaction],
  );

  const handleClaimGrandDiamond = useCallback(async () => {
    const res = await wallet.claimGrandDiamond(state.language);
    if (res.message) showToast(res.message);
    soundEngine.play(res.ok ? 'levelUp' : 'miss');
  }, [showToast, state.language, wallet]);

  const handleFeed = useCallback(
    (foodId: FoodId) => {
      const now = Date.now();
      setState((prev) => {
        const res = applyFood(prev, foodId, now);
        if (res.error === 'coins') {
          soundEngine.play('miss');
          showToast(getT(prev.language).toasts.notEnoughCoins);
          return prev;
        }
        if (res.event === 'tummy_ache') {
          soundEngine.play('sniffle');
          playStageReaction('grumpy');
          showToast(getT(prev.language).toasts.tummyAche);
        } else if (res.event === 'dewdrop_grumpy') {
          soundEngine.play('sniffle');
          playStageReaction('grumpy');
          showToast(getT(prev.language).toasts.dewdropGrumpy);
        } else if (res.event === 'remedy') {
          soundEngine.play('eat');
          playStageReaction('eat', foodId);
          showToast(getT(prev.language).toasts.remedyGiven);
        } else if (res.event === 'hibernation_wake') {
          soundEngine.play('levelUp');
          playStageReaction('evolve');
          showToast(getT(prev.language).toasts.hibernationWake);
        } else {
          soundEngine.play('eat');
          playStageReaction('eat', foodId);
        }
        earnMrx(50, 'food');
        const withRitual = trackDailyRitual(res.state, 'feed', now);
        return prev.autoRoomSwitch ? visitRoom(withRitual, 'kitchen') : withRitual;
      });
    },
    [earnMrx, playStageReaction, showToast],
  );

  const handleBath = useCallback(() => {
    const now = Date.now();
    soundEngine.play('bubblePop');
    playStageReaction('bath');
    earnMrx(50, 'general');
    setState((prev) => {
      let next: SproxiState = trackDailyRitual(
        {
          ...prev,
          asleep: false,
          sleepStartedAt: null,
          hygiene: clampStat(prev.hygiene + 40),
          joy: clampStat(prev.joy + 8),
          memoryEvents: pushMemory(prev, 'bathed', undefined, now),
        },
        'activity',
        now,
      );
      if (prev.autoRoomSwitch) next = visitRoom(next, 'bath');
      if (next.hibernating) {
        const rec = { ...next.hibernationRecovery, bath: true };
        next.hibernationRecovery = rec;
        if (rec.remedy && rec.warmMeal && rec.bath && rec.hug) {
          next = wakeFromHibernation(next, now);
          soundEngine.play('levelUp');
          showToast(getT(prev.language).toasts.hibernationWake);
        }
      }
      const res = grantXpAndCoins(touchActiveStreak(next, now), 10, 4, now);
      return res.state;
    });
  }, [playStageReaction, showToast]);

  const handleToggleSleep = useCallback(() => {
    const now = Date.now();
    setState((prev) => {
      if (!prev.asleep) {
        soundEngine.play('sleep');
        playStageReaction('sleep');
        const next: SproxiState = {
          ...prev,
          asleep: true,
          sleepStartedAt: now,
          memoryEvents: pushMemory(prev, 'slept', undefined, now),
        };
        return prev.autoRoomSwitch ? visitRoom(next, 'bedroom') : next;
      }
      // Waking up with energy < 40 causes temporary grumpiness (PDF p. 15)
      const wokeTooEarly = prev.energy < 40;
      soundEngine.play(wokeTooEarly ? 'sniffle' : 'happy');
      playStageReaction(wokeTooEarly ? 'grumpy' : 'wake');
      return {
        ...prev,
        asleep: false,
        sleepStartedAt: null,
        wokenGrumpyUntil: wokeTooEarly ? now + 1000 * 60 * 8 : null,
        memoryEvents: wokeTooEarly ? pushMemory(prev, 'woke_early', undefined, now) : prev.memoryEvents,
      };
    });
  }, [playStageReaction]);

  const handleStartFocus = useCallback((minutes: number) => {
    const now = Date.now();
    soundEngine.play('tap');
    setState((prev) => {
      const next: SproxiState = {
        ...prev,
        asleep: false,
        sleepStartedAt: null,
        focus: {
          active: true,
          startedAt: now,
          endAt: now + minutes * 60 * 1000,
          minutes,
        },
      };
      return prev.autoRoomSwitch ? visitRoom(next, 'cottage') : next;
    });
  }, []);

  const handleCancelFocus = useCallback(() => {
    soundEngine.play('tap');
    setState((prev) => ({
      ...prev,
      focus: { ...prev.focus, active: false, startedAt: null, endAt: null },
    }));
  }, []);

  const handleCompleteFocusNow = useCallback(() => {
    const now = Date.now();
    setState((prev) => {
      if (!prev.focus.active) return prev;
      const mins = prev.focus.minutes || 25;
      const coinsEarned = Math.max(8, Math.round(mins * 1.4));
      const xpEarned = Math.max(15, Math.round(mins * 2.4));
      const base: SproxiState = trackDailyRitual(
        {
          ...prev,
          focus: { ...prev.focus, active: false, startedAt: null, endAt: null },
          proudUntil: now + 1000 * 60 * 30,
          joy: clampStat(prev.joy + 15),
          weeklyStats: {
            ...prev.weeklyStats,
            focusMinutes: prev.weeklyStats.focusMinutes + mins,
          },
          memoryEvents: pushMemory(prev, 'focus_done', `${mins}m`, now),
        },
        'activity',
        now,
      );
      const res = grantXpAndCoins(touchActiveStreak(base, now), xpEarned, coinsEarned, now);
      earnMrx(Math.max(120, Math.round(mins * 26)), 'focus');
      soundEngine.play('focusDone');
      playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
      showToast(getT(prev.language).focus.completedToast(coinsEarned, xpEarned));
      return res.state;
    });
  }, [earnMrx, playStageReaction, showToast]);

  const handleToggleHabit = useCallback((habitId: string) => {
    const now = Date.now();
    const today = toDateKey(now);
    setState((prev) => {
      let checkedNow = false;
      const habits = prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(today);
        checkedNow = !exists;
        return {
          ...h,
          completedDates: exists
            ? h.completedDates.filter((d) => d !== today)
            : [...h.completedDates, today],
        };
      });
      if (!checkedNow) {
        return { ...prev, habits };
      }
      soundEngine.play('happy');
      playStageReaction('pet');
      const base: SproxiState = trackDailyRitual(
        {
          ...prev,
          habits,
          energy: clampStat(prev.energy + 12),
          joy: clampStat(prev.joy + 8),
          proudUntil: now + 1000 * 60 * 10,
          weeklyStats: {
            ...prev.weeklyStats,
            habitsCompleted: prev.weeklyStats.habitsCompleted + 1,
          },
          memoryEvents: pushMemory(prev, 'habit_done', habitId, now),
        },
        'activity',
        now,
      );
      const res = grantXpAndCoins(touchActiveStreak(base, now), 22, 15, now);
      earnMrx(120, 'general');
      if (res.leveledUp) {
        soundEngine.play('levelUp');
        playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
      }
      return res.state;
    });
  }, [earnMrx, playStageReaction]);

  const handleAddHabit = useCallback((title: string) => {
    setState((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: `custom_${Date.now()}`,
          titleSl: title,
          titleEn: title,
          completedDates: [],
          custom: true,
        },
      ],
    }));
  }, []);

  const handleDeleteHabit = useCallback((habitId: string) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  }, []);

  const handleLogMood = useCallback((mood: MoodValue, note: string) => {
    soundEngine.play('happy');
    playStageReaction('comfort');
    earnMrx(60, 'pet');
    setState((prev) => logMoodEntry(prev, mood, note, Date.now()));
  }, [earnMrx, playStageReaction]);

  const handleClaimChest = useCallback(
    (chestIdx: number) => {
      const today = toDateKey();
      const rewards = [25, 35, 45];
      const reward = rewards[(chestIdx + new Date().getDate()) % rewards.length];
      soundEngine.play('coin');
      playStageReaction('levelUp');
      setState((prev) => {
        if (prev.dailyChest.lastClaimDate === today) return prev;
        showToast(getT(prev.language).care.chestWon(reward));
        return {
          ...prev,
          coins: prev.coins + reward,
          dailyChest: { lastClaimDate: today },
        };
      });
    },
    [showToast],
  );

  const handleBuyOrEquip = useCallback(
    (cosmeticId: string) => {
      setState((prev) => {
        const res = buyOrEquipCosmetic(prev, cosmeticId);
        if (res.error === 'coins') {
          soundEngine.play('miss');
          showToast(getT(prev.language).toasts.notEnoughCoins);
          return prev;
        }
        soundEngine.play(res.action === 'bought' ? 'coin' : 'tap');
        playStageReaction('pet');
        return res.state;
      });
    },
    [showToast],
  );

  const handleFinishGame = useCallback(
    (gameId: MiniGameId, score: number, energyCost: number, coins: number, xp: number) => {
      soundEngine.play('coin');
      earnMrx(120 + Math.min(140, Math.round(score * 0.65)), 'play');
      setState((prev) => {
        const res = recordMiniGameResult(prev, gameId, score, energyCost, coins, xp, Date.now());
        if (res.leveledUp) {
          soundEngine.play('levelUp');
          playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
        }
        return prev.autoRoomSwitch ? visitRoom(res.state, 'garden') : res.state;
      });
    },
    [earnMrx, playStageReaction],
  );

  const handleCreateSeed = useCallback(
    (continent: ContinentId): string | null => {
      let generated: string | null = null;
      setState((prev) => {
        if (prev.seeds.available <= 0) return prev;
        const code = createGiftSeedCode(prev, continent);
        generated = code;
        const continentsReached = prev.seeds.continentsReached.includes(continent)
          ? prev.seeds.continentsReached
          : [...prev.seeds.continentsReached, continent];
        const nextGiven = [
          ...prev.seeds.given,
          {
            code,
            createdAt: Date.now(),
            continent,
            recipientName: 'Friend',
            reachedLvl5: false,
          },
        ];
        const treesPlanted = Math.floor(nextGiven.length / 5);
        soundEngine.play('happy');
        showToast(getT(prev.language).toasts.seedCreated);
        return {
          ...prev,
          seeds: {
            ...prev.seeds,
            available: prev.seeds.available - 1,
            given: nextGiven,
            continentsReached,
            treesPlanted,
          },
        };
      });
      return generated;
    },
    [showToast],
  );

  const handlePlantSeed = useCallback(
    (code: string) => {
      const parsed = parseSeedCode(code);
      if (!parsed) {
        soundEngine.play('miss');
        showToast(t.toasts.seedInvalid);
        return;
      }
      soundEngine.play('levelUp');
      playStageReaction('evolve');
      setState((prev) => {
        const continentsReached = prev.seeds.continentsReached.includes(parsed.continent)
          ? prev.seeds.continentsReached
          : [...prev.seeds.continentsReached, parsed.continent];
        const ownedCosmetics = prev.ownedCosmetics.includes(parsed.heartColor)
          ? prev.ownedCosmetics
          : [...prev.ownedCosmetics, parsed.heartColor];
        showToast(getT(prev.language).toasts.seedPlanted);
        return {
          ...prev,
          parentName: parsed.parentName,
          ownedCosmetics,
          equippedCosmetics: {
            ...prev.equippedCosmetics,
            heartColor: parsed.heartColor,
          },
          seeds: {
            ...prev.seeds,
            continentsReached,
          },
          memoryEvents: pushMemory(prev, 'seed_planted', parsed.parentName, Date.now()),
        };
      });
    },
    [showToast, t.toasts.seedInvalid],
  );

  const handleExportSave = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sproxi-save-${toDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t.toasts.exported);
  }, [state, showToast, t.toasts.exported]);

  const handleImportSave = useCallback(
    (json: string) => {
      try {
        const parsed = JSON.parse(json) as Partial<SproxiState>;
        if (!parsed || typeof parsed !== 'object' || !('level' in parsed)) {
          throw new Error('invalid');
        }
        const merged = mergeWithDefaultState(parsed);
        setState(merged);
        soundEngine.play('happy');
        showToast(t.toasts.imported);
      } catch {
        soundEngine.play('miss');
        showToast(t.toasts.importError);
      }
    },
    [showToast, t.toasts.importError, t.toasts.imported],
  );

  const handleExportGLB = useCallback(async () => {
    const blob = await stageRef.current?.exportGLB();
    if (!blob) {
      showToast(state.language === 'sl' ? 'Izvoz .GLB ni uspel.' : 'GLB export failed.');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sproxi-${state.stage}-${toDateKey()}.glb`;
    a.click();
    URL.revokeObjectURL(url);
    soundEngine.play('happy');
    showToast(
      state.language === 'sl'
        ? `3D model sproxi-${state.stage}.glb je izvožen!`
        : `Exported 3D model sproxi-${state.stage}.glb!`,
    );
  }, [showToast, state.language, state.stage]);

  const handleImportGLB = useCallback(
    async (file: File) => {
      try {
        const buffer = await file.arrayBuffer();
        if (stageRef.current) {
          await stageRef.current.loadCustomGLB(buffer);
          setHasCustomGlb(true);
          soundEngine.play('levelUp');
          showToast(
            state.language === 'sl'
              ? `3D model "${file.name}" je naložen na oder!`
              : `Loaded 3D model "${file.name}" onto the stage!`,
          );
        } else {
          // Switching from 2D HD mode -> mount 3D stage and apply buffer on mount
          pendingGlbRef.current = { buffer, name: file.name };
          setRenderMode('3d');
          setActiveDrawer(null);
        }
      } catch {
        soundEngine.play('miss');
        showToast(
          state.language === 'sl'
            ? 'Datoteke .GLB ni bilo mogoče prebrati.'
            : 'Could not read that .GLB file.',
        );
      }
    },
    [showToast, state.language],
  );

  // Apply pending .GLB upload immediately once 3D stage mounts
  useEffect(() => {
    if (renderMode !== '3d' || !pendingGlbRef.current) return;
    const pending = pendingGlbRef.current;
    pendingGlbRef.current = null;
    const timer = window.setTimeout(async () => {
      try {
        if (!stageRef.current) return;
        await stageRef.current.loadCustomGLB(pending.buffer);
        setHasCustomGlb(true);
        soundEngine.play('levelUp');
        showToast(
          state.language === 'sl'
            ? `3D model "${pending.name}" je naložen na oder!`
            : `Loaded 3D model "${pending.name}" onto the stage!`,
        );
      } catch {
        soundEngine.play('miss');
        showToast(
          state.language === 'sl'
            ? 'Datoteke .GLB ni bilo mogoče prebrati.'
            : 'Could not read that .GLB file.',
        );
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [renderMode, showToast, state.language]);

  const handleClearCustomGLB = useCallback(() => {
    stageRef.current?.clearCustomGLB();
    setHasCustomGlb(false);
    soundEngine.play('tap');
    showToast(
      state.language === 'sl'
        ? 'Vgrajeni 3D Sproxi je obnovljen.'
        : 'Built-in 3D Sproxi restored.',
    );
  }, [showToast, state.language]);

  const handleCharacterAction = useCallback((action: CharacterAction) => {
    soundEngine.play(action === 'dance' || action === 'wave' ? 'happy' : 'tap');
    if (action === 'stroll') {
      setState((prev) => (prev.autoRoomSwitch ? visitRoom(prev, 'garden') : prev));
    }
    hdStageRef.current?.triggerAction(action);
    stageRef.current?.triggerAction(action);
  }, []);

  const handleCopyDesignJson = useCallback(() => {
    const text = JSON.stringify(designConfig, null, 2);
    navigator.clipboard?.writeText(text).catch(() => {});
    soundEngine.play('tap');
    showToast(
      state.language === 'sl'
        ? 'Nastavitve lika (JSON) kopirane v odložišče.'
        : 'Character JSON recipe copied to clipboard.',
    );
  }, [designConfig, showToast, state.language]);

  const handleStudioStageChange = useCallback((nextStage: StageId) => {
    const stageLevels: Record<StageId, number> = {
      egg: 0,
      baby: 1,
      child: 6,
      teen: 16,
      adult: 31,
    };
    soundEngine.play('tap');
    setState((prev) => ({
      ...prev,
      stage: nextStage,
      level: Math.max(stageLevels[nextStage], nextStage === 'egg' ? 0 : stageLevels[nextStage]),
    }));
  }, []);

  // Focus countdown compact pill for live HUD
  const focusRemainingText = useMemo(() => {
    if (!state.focus.active || !state.focus.endAt) return null;
    const rem = Math.max(0, Math.ceil((state.focus.endAt - nowTick) / 1000));
    const m = String(Math.floor(rem / 60)).padStart(2, '0');
    const s = String(rem % 60).padStart(2, '0');
    return `${m}:${s}`;
  }, [state.focus.active, state.focus.endAt, nowTick]);

  const xpNeeded = xpRequired(state.level);
  const xpPercent = Math.min(100, Math.round((state.xp / Math.max(1, xpNeeded)) * 100));

  const effectiveRoomMood: RoomMood = state.asleep
    ? 'night'
    : roomMoodSetting === 'auto'
      ? detectLocalRoomMood(nowTick)
      : roomMoodSetting;

  const isNight = effectiveRoomMood === 'night';

  const moodLabel =
    roomMoodSetting === 'auto'
      ? state.language === 'sl'
        ? 'Samodejno'
        : 'Auto'
      : roomMoodSetting === 'morning'
        ? state.language === 'sl'
          ? 'Jutro'
          : 'Morning'
        : roomMoodSetting === 'day'
          ? state.language === 'sl'
            ? 'Dan'
            : 'Day'
          : roomMoodSetting === 'golden'
            ? state.language === 'sl'
              ? 'Zlata ura'
              : 'Golden'
            : state.language === 'sl'
              ? 'Noč'
              : 'Night';

  const cycleRoomMood = () => {
    soundEngine.play('tap');
    const idx = MOOD_CYCLE.indexOf(roomMoodSetting);
    const next = MOOD_CYCLE[(idx + 1) % MOOD_CYCLE.length];
    setRoomMoodSetting(next);
  };

  const surfaceCls = isNight
    ? 'bg-[#282F47]/92 text-[#FBF7F0] border-white/12'
    : 'bg-[#FFFDF8]/94 text-[#3A2D24] border-[#3A2D24]/10';
  const mutedTextCls = isNight ? 'text-[#BDC6DF]' : 'text-[#736255]';

  const statsList = [
    { key: 'hunger', label: t.stats.hunger, val: Math.round(state.hunger), color: '#E08C4B' },
    { key: 'joy', label: t.stats.joy, val: Math.round(state.joy), color: '#E6A92E' },
    { key: 'energy', label: t.stats.energy, val: Math.round(state.energy), color: '#6B9B42' },
    { key: 'hygiene', label: t.stats.hygiene, val: Math.round(state.hygiene), color: '#63AEA1' },
  ];

  const inStudio = studioOpen && state.onboarded;
  const effectiveWeather: WeatherMode =
    weatherMode !== 'clear'
      ? weatherMode
      : !state.muted && ambientSound === 'rain'
        ? 'rain'
        : 'clear';
  const hasRoyalAurora = isFeatureUnlocked('royalAuroraPack', wallet.unlocks, state);
  const readyCropCount = garden.plots.filter(
    (p) => p.cropId && p.readyAt && p.readyAt <= nowTick,
  ).length;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden select-none">
      {/* Full-viewport Interactive Stage: HD Pixar Render Mode OR Live 3D Three.js Stage */}
      {renderMode === 'hd' && !inStudio ? (
        <HdPixarStage
          ref={hdStageRef}
          stage={state.stage}
          emotion={emotion}
          asleep={state.asleep}
          roomMood={effectiveRoomMood}
          roomId={state.roomId}
          weather={effectiveWeather}
          auroraActive={hasRoyalAurora && auroraActive}
          focusActive={state.focus.active}
          accessories={accessories}
          roomDecor={state.equippedRoomDecor}
          language={state.language}
          onTouchZone={handleTouchZone}
          onRubCombo={handleRubCombo}
          onBubblePop={handleBubblePop}
          onCycleRoomMood={cycleRoomMood}
        />
      ) : (
        <SproxiStage
          ref={stageRef}
          stage={state.stage}
          emotion={emotion}
          accessories={accessories}
          designConfig={designConfig}
          studioBackdrop={inStudio ? studioBackdrop : 'room'}
          turntable={inStudio && turntable}
          studioMode={inStudio}
          asleep={state.asleep}
          roomMood={effectiveRoomMood}
          liteMode={state.liteMode}
          onTouchZone={handleTouchZone}
        />
      )}

      {/* Offline Banner */}
      <OfflineIndicator language={state.language} />

      {/* 3D CHARACTER STUDIO WORKBENCH MODE */}
      {inStudio && (
        <StudioWorkbench
          language={state.language}
          config={designConfig}
          stage={state.stage}
          emotion={emotion}
          forcedEmotion={state.forcedEmotion}
          studioBackdrop={studioBackdrop}
          turntable={turntable}
          onChangeConfig={setDesignConfig}
          onSelectPreset={(cfg, name) => {
            soundEngine.play('tap');
            setDesignConfig(cfg);
            showToast(state.language === 'sl' ? `Primer: ${name}` : `Preset: ${name}`);
          }}
          onChangeBackdrop={(m) => {
            soundEngine.play('tap');
            setStudioBackdrop(m);
          }}
          onToggleTurntable={() => {
            soundEngine.play('tap');
            setTurntable((v) => !v);
          }}
          onCameraPreset={(p) => {
            soundEngine.play('tap');
            stageRef.current?.setCameraPreset(p);
          }}
          onChangeStage={handleStudioStageChange}
          onForceEmotion={(forcedEmotion) => {
            soundEngine.play('tap');
            setState((prev) => ({ ...prev, forcedEmotion }));
          }}
          hasCustomGlb={hasCustomGlb}
          onImportGLB={handleImportGLB}
          onClearCustomGLB={handleClearCustomGLB}
          onExportGLB={handleExportGLB}
          onCopyJson={handleCopyDesignJson}
          onExit={() => {
            soundEngine.play('tap');
            setStudioOpen(false);
          }}
        />
      )}

      {/* Top Calm Minimal HUD Bar (hidden while in 3D Studio) */}
      {/* Telefon: 1. vrsta = Kalček + G + meni, 2. vrsta = stanje + soba + vrt + zvok. Računalnik: vse v eni vrsti. */}
      <header
        className={`safe-top pointer-events-none fixed inset-x-0 top-0 z-20 flex-wrap items-center gap-2 px-3 pt-3 sm:items-start sm:justify-between sm:px-6 ${
          inStudio ? 'hidden' : 'flex'
        }`}
      >
        {/* Left: Companion Identity + Unboxed Metadata + Inline Coins + Sleek XP line */}
        <div
          className={`pointer-events-auto order-1 min-w-0 flex-1 basis-[calc(100%-100px)] sm:order-none sm:max-w-[270px] sm:flex-none sm:shrink-0 sm:basis-auto rounded-2xl border px-3.5 py-2.5 shadow-sm transition-colors ${surfaceCls}`}
        >
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="font-display truncate text-base font-bold tracking-tight">
                {state.name}
              </h1>
              <button
                type="button"
                onClick={handleSecretLevelTap}
                className={`font-mono-num shrink-0 text-xs font-semibold ${mutedTextCls}`}
              >
                {t.levelShort} {state.level}
              </button>
            </div>
            <span className="font-mono-num inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#C88E1B]">
              <Coins className="h-3.5 w-3.5 text-[#E6A92E]" />
              {state.coins}
            </span>
          </div>
          <div className={`mt-0.5 flex items-center gap-1.5 text-xs ${mutedTextCls}`}>
            <span>{t.stages[state.stage]}</span>
            <span aria-hidden="true">·</span>
            <span>{t.emotions[emotion]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{t.streakDays(state.streakDays)}</span>
          </div>
          <div
            className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${
              isNight ? 'bg-white/12' : 'bg-[#3A2D24]/10'
            }`}
          >
            <div
              className="h-full rounded-full bg-[#6B9B42] transition-all duration-300"
              style={{ width: `${xpPercent}%` }}
            />
          </div>
        </div>

        {/* Right: Calm Control Strip + RAXDEV Economy */}
        <div className="pointer-events-auto contents sm:flex sm:items-center sm:justify-end sm:gap-2">
          {/* Uniform RAXDEV Currency Bar: mRX · RX · 💎 + shared economy ? button */}
          <div className="relative order-4 flex min-w-0 flex-1 items-center gap-1 sm:order-none sm:flex-none">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('tap');
                setRoomPickerOpen(false);
                setAmbientPickerOpen(false);
                setMoreMenuOpen(false);
                setRaxModal({ mode: 'exchange' });
              }}
              aria-label={state.language === 'sl' ? 'RAXDEV Menjalnica' : 'RAXDEV Exchange'}
              className={`font-mono-num flex h-[42px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-2xl border px-2 text-[11px] tracking-tight sm:px-3 sm:text-xs sm:tracking-normal font-bold shadow-sm transition-colors hover:border-[#6B9B42] whitespace-nowrap ${surfaceCls}`}
            >
              <span className="truncate">
                <Zn t={formatRaxdevBar(wallet.mrx, wallet.rxCoins, wallet.raxDiamonds, wallet.bridgeReady)} />
              </span>
            </button>
            <button
              type="button"
              data-rx-economy
              aria-label="Kako deluje ekonomija"
              onClick={dismissEconomyHint}
              className={`hidden h-[42px] w-[36px] shrink-0 items-center sm:flex justify-center rounded-2xl border text-xs font-bold shadow-sm transition-colors hover:border-[#6B9B42] ${surfaceCls}`}
            >
              ?
            </button>

            {/* First-launch one-time hint with the same data-rx-economy ? button */}
            {loaded && state.onboarded && showEconomyHint && (
              <div
                role="status"
                className={`animate-pop-in absolute left-0 top-[48px] z-30 flex items-center gap-2 sm:left-auto sm:right-0 rounded-2xl border px-3 py-2 text-xs shadow-lg whitespace-nowrap ${surfaceCls}`}
              >
                <span className="font-medium">
                  <Zn t={state.language === 'sl'
                    ? 'Kako delujejo mRX · RX · 💎?'
                    : 'How do mRX · RX · 💎 work?'} />
                </span>
                <button
                  type="button"
                  data-rx-economy
                  aria-label="Kako deluje ekonomija"
                  onClick={dismissEconomyHint}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#6B9B42] text-xs font-bold text-white hover:bg-[#5B8636]"
                >
                  ?
                </button>
                <button
                  type="button"
                  onClick={dismissEconomyHint}
                  aria-label={state.language === 'sl' ? 'Zapri namig' : 'Dismiss tip'}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/5 ${mutedTextCls}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Room Switcher (HD mode) */}
          {renderMode === 'hd' && (
            <div className="relative order-5 sm:order-none">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('tap');
                  setAmbientPickerOpen(false);
                  setMoreMenuOpen(false);
                  setRoomPickerOpen((v) => !v);
                }}
                aria-label={t.rooms.title}
                className={`flex h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-semibold shadow-sm transition-colors ${surfaceCls}`}
              >
                {state.roomId === 'cottage' ? (
                  <Home className="h-4 w-4 text-[#6B9B42]" />
                ) : state.roomId === 'kitchen' ? (
                  <UtensilsCrossed className="h-4 w-4 text-[#D47B62]" />
                ) : state.roomId === 'bath' ? (
                  <Bath className="h-4 w-4 text-[#58A396]" />
                ) : state.roomId === 'bedroom' ? (
                  <BedDouble className="h-4 w-4 text-[#8B6EC4]" />
                ) : (
                  <Trees className="h-4 w-4 text-[#5A8E4B]" />
                )}
                <span className="hidden sm:inline">{t.rooms[state.roomId]}</span>
              </button>

              {roomPickerOpen && (
                <div
                  className={`animate-pop-in absolute top-[48px] right-0 z-40 w-60 rounded-2xl border p-2 shadow-xl ${surfaceCls}`}
                >
                  <div className="grid grid-cols-2 gap-1.5">
                    {ROOM_ORDER.map((rId) => {
                      const active = state.roomId === rId;
                      return (
                        <button
                          key={rId}
                          type="button"
                          onClick={() => handleSelectRoom(rId)}
                          className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                            rId === 'bedroom' ? 'col-span-2 justify-center' : ''
                          } ${
                            active
                              ? 'bg-[#6B9B42] text-white'
                              : isNight
                                ? 'bg-white/8 text-[#FBF7F0] hover:bg-white/15'
                                : 'bg-[#F4EEE4] text-[#3A2D24] hover:bg-[#EAE0D0]'
                          }`}
                        >
                          {rId === 'cottage' ? (
                            <Home className="h-3.5 w-3.5 shrink-0" />
                          ) : rId === 'kitchen' ? (
                            <UtensilsCrossed className="h-3.5 w-3.5 shrink-0" />
                          ) : rId === 'bath' ? (
                            <Bath className="h-3.5 w-3.5 shrink-0" />
                          ) : rId === 'bedroom' ? (
                            <BedDouble className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Trees className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate whitespace-nowrap">{t.rooms[rId]}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleAutoRoom}
                    className={`mt-1.5 flex min-h-[34px] w-full items-center justify-between rounded-xl border px-2.5 text-[11px] font-semibold transition-colors ${
                      state.autoRoomSwitch
                        ? 'border-[#6B9B42]/40 bg-[#6B9B42]/15 text-[#6B9B42]'
                        : isNight
                          ? 'border-white/10 bg-white/5 text-[#BDC6DF]'
                          : 'border-[#3A2D24]/10 bg-[#FAF6EE] text-[#736255]'
                    }`}
                  >
                    <span>{t.rooms.autoLabel}</span>
                    <span>{state.autoRoomSwitch ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Herb Garden & Weather Quick Button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.play('tap');
              setRoomPickerOpen(false);
              setAmbientPickerOpen(false);
              setMoreMenuOpen(false);
              setActiveDrawer('garden');
            }}
            aria-label={state.language === 'sl' ? 'Vrtiček in vreme' : 'Herb Garden & Weather'}
            className={`relative order-6 flex h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-2xl border px-3 sm:order-none text-xs font-bold shadow-sm transition-colors whitespace-nowrap ${surfaceCls}`}
          >
            <Sprout className="h-4 w-4 text-[#6B9B42]" />
            <span className="hidden md:inline">
              {state.language === 'sl' ? 'Vrtiček' : 'Garden'}
            </span>
            {readyCropCount > 0 && (
              <span className="font-mono-num rounded-md bg-[#6B9B42] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {readyCropCount}
              </span>
            )}
          </button>

          {/* Ambient Soundscapes & Mute Popover */}
          <div className="relative order-7 sm:order-none">
            <button
              type="button"
              onClick={() => {
                setRoomPickerOpen(false);
                setMoreMenuOpen(false);
                setAmbientPickerOpen((v) => !v);
              }}
              aria-label={t.ambient.title}
              title={t.ambient.title}
              className={`flex min-h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-2xl border px-2.5 text-xs font-semibold shadow-sm transition-colors ${surfaceCls}`}
            >
              {state.muted ? (
                <VolumeX className="h-4 w-4 text-[#A09080]" />
              ) : ambientSound === 'rain' ? (
                <CloudRain className="h-4 w-4 text-[#4EA4C2]" />
              ) : ambientSound === 'hearth' ? (
                <Flame className="h-4 w-4 text-[#D97A3E]" />
              ) : ambientSound === 'meadow' ? (
                <Trees className="h-4 w-4 text-[#6B9B42]" />
              ) : ambientSound === 'chimes' ? (
                <Music className="h-4 w-4 text-[#D99B26]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#6B9B42]" />
              )}
            </button>

            {ambientPickerOpen && (
              <div
                className={`animate-pop-in absolute top-[48px] right-0 z-40 w-60 rounded-2xl border p-2.5 shadow-xl ${surfaceCls}`}
              >
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <span className="font-display text-xs font-bold">{t.ambient.title}</span>
                  <span className={`text-[11px] ${mutedTextCls}`}>
                    {state.muted ? 'OFF' : t.ambient.items[ambientSound]}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {AMBIENT_SOUND_ORDER.map((id) => {
                    const active = !state.muted && ambientSound === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectAmbient(id)}
                        className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold transition-colors ${
                          id === 'chimes' ? 'col-span-2 justify-center' : ''
                        } ${
                          active
                            ? 'bg-[#6B9B42] text-white'
                            : isNight
                              ? 'bg-white/8 text-[#FBF7F0] hover:bg-white/15'
                              : 'bg-[#F4EEE4] text-[#3A2D24] hover:bg-[#EAE0D0]'
                        }`}
                      >
                        {id === 'off' ? (
                          <VolumeX className="h-3.5 w-3.5 shrink-0" />
                        ) : id === 'rain' ? (
                          <CloudRain className="h-3.5 w-3.5 shrink-0" />
                        ) : id === 'hearth' ? (
                          <Flame className="h-3.5 w-3.5 shrink-0" />
                        ) : id === 'meadow' ? (
                          <Trees className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Music className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span className="truncate whitespace-nowrap">{t.ambient.items[id]}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, muted: !prev.muted }))}
                  className={`mt-2 flex min-h-[36px] w-full items-center justify-between rounded-xl border px-2.5 text-[11px] font-semibold transition-colors ${
                    !state.muted
                      ? 'border-[#6B9B42]/40 bg-[#6B9B42]/15 text-[#6B9B42]'
                      : isNight
                        ? 'border-white/10 bg-white/5 text-[#BDC6DF]'
                        : 'border-[#3A2D24]/10 bg-[#FAF6EE] text-[#736255]'
                  }`}
                >
                  <span>{t.ambient.sfxToggle}</span>
                  <span>{state.muted ? 'OFF' : 'ON'}</span>
                </button>
              </div>
            )}
          </div>

          {/* RX Portal / Google račun (enako mesto kot v drugih aplikacijah RAXDEV) */}
          <div
            id="rx-login"
            style={{ '--rxc-s': '42px' } as CSSProperties}
            className="order-2 flex h-[42px] w-[42px] shrink-0 items-center justify-center sm:order-none"
          />

          {/* Clean Organized "Več / Menu" Dropdown (keeps main stage calm & unobstructed) */}
          <div className="relative order-3 sm:order-none">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('tap');
                setRoomPickerOpen(false);
                setAmbientPickerOpen(false);
                setMoreMenuOpen((v) => !v);
              }}
              aria-label={t.dock.more}
              className={`flex h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-2xl border px-3 text-xs font-bold shadow-sm transition-colors ${surfaceCls}`}
            >
              <Menu className="h-4 w-4" />
              <span className="hidden sm:inline">{t.dock.more}</span>
            </button>

            {moreMenuOpen && (
              <div
                className={`animate-pop-in absolute top-[48px] right-0 z-40 w-64 rounded-2xl border p-2.5 shadow-xl ${surfaceCls}`}
              >
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setActiveDrawer('journal');
                    }}
                    className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold ${
                      isNight ? 'hover:bg-white/10' : 'hover:bg-[#F4EEE4]'
                    }`}
                  >
                    <BookOpen className="h-4 w-4 text-[#D99B26]" />
                    <span>{t.journal.title}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setActiveDrawer('photo');
                    }}
                    className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold ${
                      isNight ? 'hover:bg-white/10' : 'hover:bg-[#F4EEE4]'
                    }`}
                  >
                    <Camera className="h-4 w-4 text-[#6B9B42]" />
                    <span>{t.photo.title}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setActiveDrawer('lineage');
                    }}
                    className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold ${
                      isNight ? 'hover:bg-white/10' : 'hover:bg-[#F4EEE4]'
                    }`}
                  >
                    <Globe className="h-4 w-4 text-[#58A396]" />
                    <span>{t.lineage.title}</span>
                  </button>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={cycleRoomMood}
                      className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold ${
                        isNight ? 'bg-white/8 hover:bg-white/14' : 'bg-[#F4EEE4] hover:bg-[#EAE0D0]'
                      }`}
                    >
                      {effectiveRoomMood === 'morning' ? (
                        <Sunrise className="h-3.5 w-3.5 text-[#E5925A]" />
                      ) : effectiveRoomMood === 'day' ? (
                        <Sun className="h-3.5 w-3.5 text-[#E6A92E]" />
                      ) : effectiveRoomMood === 'golden' ? (
                        <Sunset className="h-3.5 w-3.5 text-[#DE8740]" />
                      ) : (
                        <Moon className="h-3.5 w-3.5 text-[#FFD166]" />
                      )}
                      <span>{moodLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          language: prev.language === 'sl' ? 'en' : 'sl',
                        }))
                      }
                      className={`flex min-h-[36px] items-center justify-center rounded-xl px-2 text-xs font-bold uppercase ${
                        isNight ? 'bg-white/8 hover:bg-white/14' : 'bg-[#F4EEE4] hover:bg-[#EAE0D0]'
                      }`}
                    >
                      {state.language === 'sl' ? 'Jezik: SL' : 'Lang: EN'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      setActiveDrawer('settings');
                    }}
                    className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold ${
                      isNight ? 'hover:bg-white/10' : 'hover:bg-[#F4EEE4]'
                    }`}
                  >
                    <Settings className="h-4 w-4 text-[#736255]" />
                    <span>{t.settings.title}</span>
                  </button>

                  <button
                    type="button"
                    data-rx-economy
                    onClick={() => {
                      setMoreMenuOpen(false);
                      dismissEconomyHint();
                    }}
                    className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold sm:hidden ${
                      isNight ? 'hover:bg-white/10' : 'hover:bg-[#F4EEE4]'
                    }`}
                  >
                    <Coins className="h-4 w-4 text-[#E6A92E]" />
                    <span><Zn t={state.language === 'sl' ? 'Kako delujejo mRX, RX in 💎' : 'How mRX, RX and 💎 work'} /></span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      openAssistant();
                    }}
                    className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold sm:hidden ${
                      isNight ? 'hover:bg-white/10' : 'hover:bg-[#F4EEE4]'
                    }`}
                  >
                    <span aria-hidden="true" className="mx-0.5 h-3 w-3 rounded-[3px] bg-[#22C55E]" />
                    <span>{state.language === 'sl' ? 'Pomočnik RXDEV1' : 'RXDEV1 assistant'}</span>
                  </button>
                </div>

                {/* Studio & 3D Tools Section (hidden unless Developer Mode is active) */}
                {devMode && (
                <div
                  className={`mt-2 border-t pt-2 ${
                    isNight ? 'border-white/12' : 'border-[#3A2D24]/10'
                  }`}
                >
                  <div className={`mb-1 flex items-center justify-between px-2 text-[10px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                    <span>{state.language === 'sl' ? 'Developer · Studio & 3D' : 'Developer · Studio & 3D'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        disableDevMode();
                      }}
                      className="text-[10px] font-bold text-[#B44030] hover:underline"
                    >
                      OFF
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setActiveDrawer('hdGallery');
                      }}
                      className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#6B9B42] px-2 text-[11px] font-bold text-white hover:bg-[#5B8636]"
                    >
                      <Images className="h-3.5 w-3.5" />
                      <span>{state.language === 'sl' ? 'HD Slike' : 'HD Art'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setRenderMode((m) => (m === 'hd' ? '3d' : 'hd'));
                      }}
                      className={`flex min-h-[36px] items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-bold ${
                        isNight ? 'bg-white/10 hover:bg-white/18' : 'bg-[#F4EEE4] hover:bg-[#EAE0D0]'
                      }`}
                    >
                      <Box className="h-3.5 w-3.5 text-[#6B9B42]" />
                      <span>{renderMode === 'hd' ? '3D pogled' : '2D HD'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setActiveDrawer(null);
                        setRenderMode('3d');
                        setStudioOpen(true);
                      }}
                      className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#3A2D24] px-2 text-[11px] font-bold text-[#FFFDF8] hover:bg-[#524034]"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-[#FFD166]" />
                      <span>3D Studio</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setActiveDrawer(null);
                        setKalcekV4Open(true);
                      }}
                      className="flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-[#FFF4D6] px-2 text-[11px] font-bold text-[#6E4912] hover:bg-[#FEE8B0]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#D99116]" />
                      <span>Kalček 4.0</span>
                    </button>
                  </div>

                  {renderMode === '3d' && (
                    <div className="mt-1.5 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          stageRef.current?.resetCamera();
                          setMoreMenuOpen(false);
                        }}
                        className={`flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-xl text-[11px] font-semibold ${
                          isNight ? 'bg-white/8' : 'bg-[#F4EEE4]'
                        }`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{state.language === 'sl' ? 'Ponastavi kamero' : 'Reset Cam'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, liteMode: !prev.liteMode }))
                        }
                        className={`flex min-h-[34px] items-center justify-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold ${
                          isNight ? 'bg-white/8' : 'bg-[#F4EEE4]'
                        }`}
                      >
                        <Zap className="h-3.5 w-3.5 text-[#6B9B42]" />
                        <span>{state.liteMode ? 'Lite' : 'HD'}</span>
                      </button>
                    </div>
                  )}
                </div>
                )}

                <div
                  className={`mt-2 flex justify-center border-t pt-2 ${
                    isNight ? 'border-white/12' : 'border-[#3A2D24]/10'
                  }`}
                >
                  <PWAInstallButton language={state.language} />
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Active Focus Banner (top center below HUD when focusing) */}
      {!inStudio && focusRemainingText && (
        <button
          type="button"
          onClick={() => setActiveDrawer('focus')}
          className="fixed top-[140px] sm:top-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-[#6B9B42]/35 bg-[#F1F7E9] px-4 py-2 text-xs font-semibold text-[#3C6120] shadow-sm"
        >
          <Headphones className="h-4 w-4 text-[#6B9B42]" />
          <span className="font-mono-num text-sm">{focusRemainingText}</span>
        </button>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="animate-pop-in fixed top-[144px] sm:top-24 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-2xl bg-[#3A2D24] px-4 py-2.5 text-center text-xs font-medium text-[#FFFDF8] shadow-lg">
          {toast}
        </div>
      )}

      {/* Challenge Hibernation 4-step Recovery Card */}
      {!inStudio && state.hibernating && !activeDrawer && (
        <div className="fixed bottom-44 left-1/2 z-20 w-[min(420px,92vw)] -translate-x-1/2 rounded-3xl border border-[#3A2D24]/12 bg-[#FFFDF8] p-4 shadow-lg">
          <h2 className="font-display text-sm font-bold text-[#3A2D24]">{t.hibernation.title}</h2>
          <p className="mt-1 text-xs text-[#736255]">{t.hibernation.desc}</p>
          <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
            {(
              [
                ['remedy', t.hibernation.steps.remedy],
                ['warmMeal', t.hibernation.steps.warmMeal],
                ['bath', t.hibernation.steps.bath],
                ['hug', t.hibernation.steps.hug],
              ] as const
            ).map(([k, lbl]) => (
              <div
                key={k}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-medium ${
                  state.hibernationRecovery[k]
                    ? 'bg-[#F1F7E9] text-[#3C6120] line-through'
                    : 'bg-white text-[#3A2D24]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{lbl}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Dock (Zero side-panel occlusion!) */}
      {!inStudio && (
      <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-3">
        {/* Interactive Play Controls (Jump, Walk, Wave, Dance — works in both 2D HD & 3D!) */}
        {!dockCollapsed &&
          state.stage !== 'egg' &&
          !state.asleep &&
          !state.hibernating && (
            <div
              title={
                renderMode === '3d'
                  ? state.language === 'sl'
                    ? 'Tapni na tla za hojo · WASD / puščice · Preslednica za skok'
                    : 'Tap floor to walk · WASD / Arrows · Space to jump'
                  : state.language === 'sl'
                    ? 'Tapni Kalčka za božanje ali izberi akcijo'
                    : 'Tap Kalček to pet or pick an action'
              }
              className="pointer-events-auto mb-2 grid w-full max-w-[440px] grid-cols-4 gap-1.5 sm:flex sm:w-auto sm:max-w-none sm:justify-center"
            >
              {(
                [
                  {
                    action: 'jump' as CharacterAction,
                    label: state.language === 'sl' ? 'Skoči' : 'Jump',
                    icon: ArrowUp,
                  },
                  {
                    action: 'stroll' as CharacterAction,
                    label: state.language === 'sl' ? 'Sprehod' : 'Walk',
                    icon: Footprints,
                  },
                  {
                    action: 'wave' as CharacterAction,
                    label: state.language === 'sl' ? 'Pomahaj' : 'Wave',
                    icon: Hand,
                  },
                  {
                    action: 'dance' as CharacterAction,
                    label: state.language === 'sl' ? 'Zapleši' : 'Dance',
                    icon: Music,
                  },
                ] as const
              ).map(({ action, label, icon: Icon }) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => handleCharacterAction(action)}
                  className={`flex h-9 min-w-0 items-center justify-center gap-1 rounded-2xl border px-1 text-[11px] tracking-tight sm:gap-1.5 sm:px-3 sm:text-xs sm:tracking-normal font-semibold shadow-sm transition-transform active:scale-95 ${surfaceCls}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-[#6B9B42]" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          )}

        <div className="mb-2 flex w-full max-w-[680px] items-center justify-center gap-1.5">
        {/* Speech Bubble / Egg Progress right above the dock */}
        {!dockCollapsed && !state.hibernating && (
          <div
            className={`pointer-events-auto flex min-h-9 min-w-0 max-w-[460px] flex-1 items-center justify-center rounded-2xl border px-3.5 py-1.5 text-center sm:flex-none text-xs font-medium shadow-sm transition-colors ${surfaceCls}`}
          >
            {state.stage === 'egg' ? (
              <span>
                {t.egg.tapToHatch} ·{' '}
                <strong className="font-mono-num text-[#6B9B42]">
                  {t.egg.hatchingProgress(state.xp, xpNeeded)}
                </strong>
              </span>
            ) : (
              <span>“{speech}”</span>
            )}
          </div>
        )}

        {/* Collapse / Zen toggle button */}
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-label={dockCollapsed ? 'Show controls' : 'Hide controls'}
          className={`pointer-events-auto flex h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold shadow-xs transition-colors ${surfaceCls}`}
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>{state.language === 'sl' ? 'Prikaži meni' : 'Show Controls'}</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{state.language === 'sl' ? 'Zen pogled' : 'Zen View'}</span>
            </>
          )}
        </button>
        </div>

        {/* Main Unified Dock */}
        {!dockCollapsed && (
          <div
            className={`pointer-events-auto w-full max-w-[min(680px,96vw)] rounded-3xl border px-3 py-2.5 shadow-lg transition-colors ${surfaceCls}`}
          >
            {/* Clean 4-stat micro-bar strip (unboxed tabular labels, zero pills) */}
            <div
              className={`grid grid-cols-4 gap-3 border-b px-1 pb-2.5 ${
                isNight ? 'border-white/10' : 'border-[#3A2D24]/10'
              }`}
            >
              {statsList.map((st) => (
                <div key={st.key} className="min-w-0">
                  <div className="flex items-baseline justify-between gap-1 text-[11px]">
                    <span className={`truncate font-medium ${mutedTextCls}`}>{st.label}</span>
                    <span
                      className={`font-mono-num font-semibold ${
                        st.val < 30 ? 'text-[#D15545]' : ''
                      }`}
                    >
                      {st.val}%
                    </span>
                  </div>
                  <div
                    className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${
                      isNight ? 'bg-white/12' : 'bg-[#3A2D24]/10'
                    }`}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${st.val}%`,
                        backgroundColor: st.val < 30 ? '#D95D5D' : st.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* 5 Ergonomic Thumb Actions */}
            <nav
              aria-label="Primary actions"
              className="mt-2 grid grid-cols-5 gap-1.5"
            >
              {(
                [
                  { id: 'feed', label: t.dock.feed, icon: Utensils },
                  { id: 'play', label: t.dock.play, icon: Gamepad2 },
                  { id: 'focus', label: t.dock.focus, icon: Headphones },
                  { id: 'habits', label: t.dock.habits, icon: HeartHandshake },
                  { id: 'care', label: t.dock.care, icon: Sparkles },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const isActive = activeDrawer === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      soundEngine.play('tap');
                      setActiveDrawer(id);
                    }}
                    className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-1.5 transition-all active:scale-[0.96] ${
                      isActive
                        ? 'bg-[#6B9B42] text-white'
                        : isNight
                          ? 'text-[#FBF7F0] hover:bg-white/10'
                          : 'text-[#3A2D24] hover:bg-[#F2EAE0]'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="truncate text-[11px] font-semibold tracking-tight whitespace-nowrap">
                      {label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </div>
      )}

      {/* Drawers */}
      {activeDrawer === 'feed' && (
        <FeedDrawer state={state} onFeed={handleFeed} onClose={() => setActiveDrawer(null)} />
      )}

      {activeDrawer === 'play' && (
        <MiniGamesDrawer
          state={state}
          onFinishGame={handleFinishGame}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'focus' && (
        <FocusDrawer
          state={state}
          ambientSound={ambientSound}
          onChangeAmbient={handleSelectAmbient}
          onStartFocus={handleStartFocus}
          onCancelFocus={handleCancelFocus}
          onCompleteFocus={handleCompleteFocusNow}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {(activeDrawer === 'habits' || activeDrawer === 'mood') && (
        <HabitsMoodDrawer
          state={state}
          initialTab={activeDrawer === 'mood' ? 'mood' : 'habits'}
          onToggleHabit={handleToggleHabit}
          onAddHabit={handleAddHabit}
          onDeleteHabit={handleDeleteHabit}
          onUpdateBedtime={(enabled, hour, minute) =>
            setState((prev) => ({ ...prev, bedtimeEnabled: enabled, bedtimeHour: hour, bedtimeMinute: minute }))
          }
          onLogMood={handleLogMood}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'care' && (
        <CareShopDrawer
          state={state}
          onBath={handleBath}
          onToggleSleep={handleToggleSleep}
          onClaimChest={handleClaimChest}
          onClaimRitual={handleClaimRitual}
          onSelectRoom={handleSelectRoom}
          onToggleAutoRoom={handleToggleAutoRoom}
          onBuyOrEquip={handleBuyOrEquip}
          onVoiceEchoPlayed={() => playStageReaction('pet')}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'garden' && (
        <GardenDrawer
          state={state}
          garden={garden}
          wallet={wallet}
          weather={effectiveWeather}
          auroraActive={hasRoyalAurora && auroraActive}
          onSelectWeather={(w) => {
            soundEngine.play('tap');
            setWeatherMode(w);
          }}
          onToggleAurora={() => {
            soundEngine.play('star');
            setAuroraActive((v) => !v);
          }}
          onPlantCrop={handlePlantCrop}
          onWaterPlot={handleWaterPlot}
          onHarvestPlot={handleHarvestPlot}
          onFeedFromPantry={handleFeedFromPantry}
          onRequestDiamondSpend={handleRequestDiamondSpend}
          onClaimGrandDiamond={handleClaimGrandDiamond}
          onOpenExchange={() => setRaxModal({ mode: 'exchange' })}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'photo' && (
        <PhotoBoothDrawer
          state={state}
          emotion={emotion}
          maxAlbumSize={hasRoyalAurora ? 18 : 6}
          onCaptureCanvas={() =>
            hdStageRef.current?.captureSnapshot() ?? stageRef.current?.captureSnapshot() ?? null
          }
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'journal' && (
        <JournalDrawer
          state={state}
          onClaimBadge={handleClaimBadge}
          onVisitRoom={(rId) => {
            handleSelectRoom(rId);
            setRenderMode('hd');
          }}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'hdGallery' && (
        <HdGalleryDrawer
          language={state.language}
          currentStage={state.stage}
          currentEmotion={emotion}
          currentRoom={state.roomId}
          onSelectStage={(st, em) => {
            handleStudioStageChange(st);
            setState((prev) => ({ ...prev, forcedEmotion: em ?? null }));
            setRenderMode('hd');
          }}
          onSelectRoom={(rId) => {
            handleSelectRoom(rId);
            setRenderMode('hd');
          }}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'lineage' && (
        <LineageDrawer
          state={state}
          onCreateSeed={handleCreateSeed}
          onPlantSeed={handlePlantSeed}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {activeDrawer === 'settings' && (
        <SettingsDevDrawer
          state={state}
          devMode={devMode}
          onEnableDevMode={enableDevMode}
          onDisableDevMode={disableDevMode}
          onOpenLoginDrawer={() => {
            setActiveDrawer(null);
            // Odpre isto Google okno kot gumb G zgoraj
            window.setTimeout(() => document.querySelector<HTMLButtonElement>('#rx-login button')?.click(), 60);
          }}
          hasCustomGlb={hasCustomGlb}
          onImportGLB={handleImportGLB}
          onClearCustomGLB={handleClearCustomGLB}
          onRename={(name) => {
            const trimmed = name.trim();
            if (trimmed) setState((prev) => ({ ...prev, name: trimmed }));
          }}
          onChangeMode={(mode: GameMode) => setState((prev) => ({ ...prev, mode }))}
          onToggleMuted={() => setState((prev) => ({ ...prev, muted: !prev.muted }))}
          onToggleLite={() => setState((prev) => ({ ...prev, liteMode: !prev.liteMode }))}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          onResetSave={() => {
            const fresh = createDefaultState();
            setState(fresh);
            setActiveDrawer(null);
          }}
          onDevAddLevel={() => {
            soundEngine.play('levelUp');
            setState((prev) => {
              const res = grantXpAndCoins(prev, xpRequired(prev.level), 25, Date.now());
              playStageReaction(res.evolvedTo ? 'evolve' : 'levelUp');
              return res.state;
            });
          }}
          onDevNextStage={() => {
            soundEngine.play('levelUp');
            playStageReaction('evolve');
            setState((prev) => advanceToNextStage(prev, Date.now()));
          }}
          onDevForceEmotion={(forcedEmotion: EmotionId | null) => {
            setState((prev) => ({ ...prev, forcedEmotion }));
          }}
          onDevTriggerCold={() => {
            soundEngine.play('sniffle');
            setState((prev) => ({
              ...prev,
              sick: true,
              sickSince: Date.now(),
              remedyTakenAt: null,
              forcedEmotion: null,
            }));
          }}
          onDevAddCoins={() => {
            soundEngine.play('coin');
            setState((prev) => ({ ...prev, coins: prev.coins + 200 }));
          }}
          onDevAddMrx={() => {
            soundEngine.play('coin');
            wallet.addMrx(500);
          }}
          onDevSimHours={(hours: number) => {
            setState((prev) => {
              const simulatedBack = { ...prev, lastTickAt: Date.now() - hours * 3600000 };
              return simulateElapsedTime(simulatedBack, Date.now());
            });
          }}
          onClose={() => setActiveDrawer(null)}
        />
      )}

      {/* RAXDEV Menjalnica / Premalo diamantov / Potrditev porabe Modal */}
      {raxModal && (
        <RaxdevExchangeModal
          language={state.language}
          wallet={wallet}
          initialMode={raxModal.mode}
          pendingSpend={raxModal.pendingSpend}
          onShowToast={showToast}
          onClose={() => setRaxModal(null)}
        />
      )}

      {/* Evolution Ceremony Celebration Overlay */}
      {state.evolutionCelebrationStage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2018]/55 p-4">
          <div className="animate-pop-in w-full max-w-sm rounded-3xl border border-[#FFD166]/45 bg-[#FFFDF8] p-6 text-center shadow-2xl">
            <Sparkles className="mx-auto h-10 w-10 text-[#E6A92E]" />
            <h2 className="mt-3 font-display text-2xl font-bold text-[#3A2D24]">
              {t.evolution.title}
            </h2>
            <p className="mt-1.5 text-sm text-[#736255]">
              {t.evolution.subtitle(state.name, t.stages[state.evolutionCelebrationStage])}
            </p>
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({ ...prev, evolutionCelebrationStage: null }))
              }
              className="mt-5 min-h-[46px] w-full rounded-2xl bg-[#3A2D24] px-5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#4D3C30]"
            >
              {t.evolution.continueBtn}
            </button>
          </div>
        </div>
      )}

      {/* First-launch Onboarding Modal */}
      {loaded && !state.onboarded && (
        <OnboardingModal
          language={state.language}
          onChangeLanguage={(lang) => setState((prev) => ({ ...prev, language: lang }))}
          onComplete={(name, mode, startAsEgg) => {
            soundEngine.play('happy');
            setState((prev) => applyOnboarding(prev, name, mode, prev.language, startAsEgg));
          }}
        />
      )}

      {/* Fullscreen Interactive Standalone Kalček 4.0 Preview + 1-Click Download */}
      {kalcekV4Open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#F4F1EA]">
          <div className="safe-top flex items-center justify-between gap-2 border-b border-[#3A2D24]/12 bg-[#FFFDF8] px-4 py-2.5 shadow-xs">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('tap');
                  setKalcekV4Open(false);
                }}
                className="flex min-h-[38px] items-center gap-1.5 rounded-2xl border border-[#3A2D24]/15 bg-white px-3 text-xs font-bold text-[#3A2D24] hover:bg-[#F3ECE0]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{state.language === 'sl' ? 'Nazaj v igro' : 'Back to App'}</span>
              </button>
              <span className="font-display text-sm font-bold text-[#3A2D24]">
                {state.language === 'sl'
                  ? 'Kalček 4.0 — Samostojni 3D Studio'
                  : 'Kalček 4.0 — Standalone 3D Demo'}
              </span>
            </div>

            <a
              href="/kalcek_v4.html"
              download="kalcek_v4.html"
              className="flex min-h-[38px] items-center gap-1.5 rounded-2xl bg-[#3A2D24] px-3.5 text-xs font-bold text-[#FFFDF8] shadow-xs hover:bg-[#524034]"
            >
              <Download className="h-3.5 w-3.5 text-[#FFD166]" />
              <span>{state.language === 'sl' ? 'Prenesi kalcek_v4.html' : 'Download kalcek_v4.html'}</span>
            </a>
          </div>
          <iframe
            src="/kalcek_v4.html"
            title="Kalček 4.0"
            className="h-full w-full flex-1 border-0"
          />
        </div>
      )}
    </div>
  );
}
