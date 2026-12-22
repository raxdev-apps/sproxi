import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { COSMETIC_CATALOG } from '../core/catalog';
import {
  getHdCharacterImage,
  HD_ROOMS,
  PRELOAD_BABY_EMOTION_SRCS,
  ROOM_ORDER,
} from '../core/hdAssets';
import { preloadCutoutSprites, useCutoutSprite } from '../core/spriteCutout';
import type { EmotionId, FoodId, Language, ReactionType, RoomId, StageId, TouchZone } from '../core/types';
import type { RoomMood } from '../three/SproxiStage';
import type { CharacterAction } from '../three/studioTypes';

export interface HdPixarStageHandle {
  playReaction: (reaction: ReactionType, detail?: string) => void;
  triggerAction: (action: CharacterAction) => void;
  captureSnapshot: () => string | null;
}

export interface HdAccessories {
  hat: string | null;
  glasses: string | null;
  neck: string | null;
  heartColorId: string;
  focusHeadphones: boolean;
  sleepCap: boolean;
}

interface HdPixarStageProps {
  stage: StageId;
  emotion: EmotionId;
  asleep: boolean;
  roomMood: RoomMood;
  roomId: RoomId;
  weather?: 'clear' | 'rain' | 'blossom' | 'leaves' | 'snow';
  auroraActive?: boolean;
  focusActive: boolean;
  accessories: HdAccessories;
  roomDecor: string[];
  language: Language;
  onTouchZone: (zone: TouchZone) => void;
  onRubCombo?: () => void;
  onBubblePop?: () => void;
  onCycleRoomMood?: () => void;
}

interface FloatingFx {
  id: number;
  kind: 'heart' | 'sparkle' | 'bubble' | 'tear' | 'zzz' | 'cookie' | 'confetti' | 'leaf' | 'coin';
  x: number;
  y: number;
  color?: string;
}

interface PoppableBubble {
  id: number;
  x: number; // % viewport
  y: number; // % viewport
  size: number; // px
  duration: number;
  delay: number;
}

interface FlyingFood {
  id: number;
  emoji: string;
}

type BounceAnim = 'idle' | 'pet' | 'jump' | 'wiggle' | 'wave' | 'dance' | 'eat';

const CONFETTI_COLORS = ['#FF6B8B', '#FFD166', '#7BC653', '#6EC6E6', '#C38CFF', '#FF9B54'];

const FOOD_EMOJI: Record<FoodId, string> = {
  dewdrop: '💧',
  wild_berry: '🍓',
  honey_cookie: '🍪',
  warm_soup: '🍲',
  fruit_bowl: '🍉',
  warm_cocoa: '☕',
  golden_nectar: '🍯',
  herbal_remedy: '🌿',
};

// Deterministic ambient dust motes / fireflies / petals
const AMBIENT_MOTES = [
  { id: 1, x: 18, y: 26, size: 5, dur: 6.8, delay: 0.2 },
  { id: 2, x: 32, y: 42, size: 4, dur: 8.1, delay: 1.4 },
  { id: 3, x: 47, y: 20, size: 6, dur: 7.4, delay: 2.1 },
  { id: 4, x: 64, y: 34, size: 4, dur: 6.2, delay: 0.8 },
  { id: 5, x: 78, y: 24, size: 5, dur: 8.6, delay: 1.9 },
  { id: 6, x: 25, y: 62, size: 3.5, dur: 7.2, delay: 3.1 },
  { id: 7, x: 73, y: 58, size: 4.5, dur: 6.9, delay: 2.6 },
  { id: 8, x: 54, y: 48, size: 3.5, dur: 7.9, delay: 0.5 },
];

const HEART_GLOW_MAP: Record<string, { hex: string; rgba: string }> = {
  heart_gold: { hex: '#FFD166', rgba: 'rgba(255, 209, 102, 0.55)' },
  heart_rose: { hex: '#FF8FA3', rgba: 'rgba(255, 130, 160, 0.72)' },
  heart_mint: { hex: '#5EEAD4', rgba: 'rgba(84, 232, 208, 0.72)' },
  heart_sky: { hex: '#7DD3FC', rgba: 'rgba(110, 206, 255, 0.72)' },
  heart_lavender: { hex: '#C4B5FD', rgba: 'rgba(190, 168, 255, 0.75)' },
};

const WEATHER_DROPS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  x: (i * 19 + 7) % 104,
  dur: 0.72 + (i % 5) * 0.14,
  delay: (i % 7) * 0.16,
  len: 16 + (i % 4) * 5,
}));

const WEATHER_FLAKES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  x: (i * 23 + 4) % 96,
  dur: 5.2 + (i % 5) * 1.1,
  delay: (i % 6) * 0.75,
  size: 7 + (i % 4) * 3,
}));

// Stage-specific anchor percentages inside the square character frame
const STAGE_ANCHORS: Record<
  StageId,
  {
    headTop: string;
    eyesTop: string;
    neckTop: string;
    heartTop: string;
    scale: number;
  }
> = {
  egg: { headTop: '24%', eyesTop: '44%', neckTop: '60%', heartTop: '54%', scale: 0.92 },
  baby: { headTop: '21.5%', eyesTop: '42.5%', neckTop: '54.5%', heartTop: '61.5%', scale: 1 },
  child: { headTop: '18.5%', eyesTop: '37.5%', neckTop: '49%', heartTop: '56.5%', scale: 0.95 },
  teen: { headTop: '15.5%', eyesTop: '33%', neckTop: '45%', heartTop: '54%', scale: 0.88 },
  adult: { headTop: '15%', eyesTop: '31.5%', neckTop: '43.5%', heartTop: '53%', scale: 0.85 },
};

export const HdPixarStage = forwardRef<HdPixarStageHandle, HdPixarStageProps>(function HdPixarStage(
  {
    stage,
    emotion,
    asleep,
    roomMood,
    roomId,
    weather = 'clear',
    auroraActive = false,
    focusActive,
    accessories,
    roomDecor,
    language,
    onTouchZone,
    onRubCombo,
    onBubblePop,
    onCycleRoomMood,
  },
  ref,
) {
  const roomImgRefs = useRef<Record<RoomId, HTMLImageElement | null>>({
    cottage: null,
    kitchen: null,
    bath: null,
    garden: null,
    bedroom: null,
  });
  const charImgRef = useRef<HTMLImageElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0 });
  const [bounceAnim, setBounceAnim] = useState<BounceAnim>('idle');
  const [strollOffsetX, setStrollOffsetX] = useState(0);
  const [facingFlip, setFacingFlip] = useState(1);
  const [particles, setParticles] = useState<FloatingFx[]>([]);
  const [popBubbles, setPopBubbles] = useState<PoppableBubble[]>([]);
  const [flyingFood, setFlyingFood] = useState<FlyingFood | null>(null);
  const [rubMeter, setRubMeter] = useState(0);
  const [lanternBright, setLanternBright] = useState(true);
  const [lightsTwinkle, setLightsTwinkle] = useState(false);
  const [plantRustling, setPlantRustling] = useState(false);
  const [kettleSteaming, setKettleSteaming] = useState(false);

  const fxIdRef = useRef(1);
  const bounceTimerRef = useRef<number | null>(null);
  const strollTimerRef = useRef<number | null>(null);
  const rubFadeTimerRef = useRef<number | null>(null);
  const rubStateRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
    totalDist: number;
    stepDist: number;
    suppressNextClick: boolean;
  }>({ active: false, lastX: 0, lastY: 0, totalDist: 0, stepDist: 0, suppressNextClick: false });

  const rawImgSrc = getHdCharacterImage(stage, emotion);
  const { displayUrl: cutoutUrl, ready: cutoutReady } = useCutoutSprite(rawImgSrc);

  // Lazily preload all baby HD emotion cutouts in the background for instant 0ms emotion swaps
  useEffect(() => {
    const id = window.setTimeout(() => {
      preloadCutoutSprites(PRELOAD_BABY_EMOTION_SRCS);
    }, 350);
    return () => window.clearTimeout(id);
  }, []);

  const spawnFx = useCallback((kind: FloatingFx['kind'], count: number) => {
    const batch: FloatingFx[] = Array.from({ length: count }, (_, idx) => ({
      id: fxIdRef.current++,
      kind,
      x: 20 + Math.random() * 60,
      y: 16 + Math.random() * 44,
      color: kind === 'confetti' ? CONFETTI_COLORS[idx % CONFETTI_COLORS.length] : undefined,
    }));
    setParticles((prev) => [...prev.slice(-18), ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1450);
  }, []);

  const spawnInteractiveBubbles = useCallback((count = 8) => {
    const batch: PoppableBubble[] = Array.from({ length: count }, (_, idx) => ({
      id: fxIdRef.current++,
      x: 16 + ((idx * 11 + Math.random() * 9) % 68),
      y: 52 + Math.random() * 20,
      size: 46 + Math.round(Math.random() * 22),
      duration: 5.2 + Math.random() * 2.4,
      delay: idx * 0.16,
    }));
    setPopBubbles((prev) => [...prev.slice(-6), ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setPopBubbles((prev) => prev.filter((b) => !ids.has(b.id)));
    }, 7600);
  }, []);

  const triggerBounce = useCallback((mode: Exclude<BounceAnim, 'idle'>, durationMs = 540) => {
    setBounceAnim(mode);
    if (bounceTimerRef.current) window.clearTimeout(bounceTimerRef.current);
    bounceTimerRef.current = window.setTimeout(() => setBounceAnim('idle'), durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (bounceTimerRef.current) window.clearTimeout(bounceTimerRef.current);
      if (strollTimerRef.current) window.clearTimeout(strollTimerRef.current);
      if (rubFadeTimerRef.current) window.clearTimeout(rubFadeTimerRef.current);
    };
  }, []);

  const effectiveMood: RoomMood = asleep ? 'night' : roomMood;
  const isNight = effectiveMood === 'night';

  useImperativeHandle(ref, () => ({
    playReaction(reaction, detail) {
      if (reaction === 'pet' || reaction === 'comfort') {
        triggerBounce('pet', 480);
        spawnFx('heart', 4);
      } else if (reaction === 'eat') {
        triggerBounce('eat', 820);
        const emoji = detail && detail in FOOD_EMOJI ? FOOD_EMOJI[detail as FoodId] : '🍪';
        const foodId = fxIdRef.current++;
        setFlyingFood({ id: foodId, emoji });
        window.setTimeout(() => {
          setFlyingFood((cur) => (cur?.id === foodId ? null : cur));
        }, 880);
        spawnFx('sparkle', 4);
      } else if (reaction === 'bath') {
        triggerBounce('wiggle', 740);
        spawnFx('bubble', 6);
        spawnInteractiveBubbles(8);
      } else if (reaction === 'levelUp' || reaction === 'evolve') {
        triggerBounce('jump', 760);
        spawnFx('confetti', 10);
        spawnFx('sparkle', 5);
        spawnFx('heart', 3);
      } else if (reaction === 'grumpy') {
        triggerBounce('wiggle', 560);
      } else {
        triggerBounce('pet', 400);
      }
    },
    triggerAction(action) {
      if (action === 'jump') {
        triggerBounce('jump', 640);
        spawnFx('sparkle', 4);
      } else if (action === 'wave') {
        triggerBounce('wave', 900);
        spawnFx('heart', 3);
      } else if (action === 'dance') {
        triggerBounce('dance', 1800);
        spawnFx('sparkle', 5);
        spawnFx('heart', 3);
      } else if (action === 'stroll') {
        const nextDir = strollOffsetX >= 0 ? -1 : 1;
        const nextOffset = nextDir * (52 + Math.round(Math.random() * 34));
        setFacingFlip(nextDir);
        setStrollOffsetX(nextOffset);
        triggerBounce('wiggle', 700);
        if (strollTimerRef.current) window.clearTimeout(strollTimerRef.current);
        strollTimerRef.current = window.setTimeout(() => {
          setStrollOffsetX(0);
          setFacingFlip(1);
        }, 2600);
      }
    },
    captureSnapshot() {
      const charImg = charImgRef.current;
      if (!charImg || !charImg.complete) return null;
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      // 1. Paint active room background (center square cover crop)
      const bg = roomImgRefs.current[roomId];
      if (bg && bg.complete && bg.naturalWidth > 0) {
        const srcSize = Math.min(bg.naturalWidth, bg.naturalHeight);
        const sx = (bg.naturalWidth - srcSize) / 2;
        const sy = (bg.naturalHeight - srcSize) / 2;
        ctx.drawImage(bg, sx, sy, srcSize, srcSize, 0, 0, 720, 720);
      } else {
        ctx.fillStyle = '#F4EFE5';
        ctx.fillRect(0, 0, 720, 720);
      }

      // Apply room mood tint
      if (effectiveMood === 'night') {
        ctx.fillStyle = 'rgba(20, 28, 56, 0.56)';
        ctx.fillRect(0, 0, 720, 720);
      } else if (effectiveMood === 'golden') {
        ctx.fillStyle = 'rgba(236, 152, 64, 0.14)';
        ctx.fillRect(0, 0, 720, 720);
      } else if (effectiveMood === 'morning') {
        ctx.fillStyle = 'rgba(255, 210, 185, 0.12)';
        ctx.fillRect(0, 0, 720, 720);
      }

      // Soft contact shadow on the rug/clearing
      const shadowGrad = ctx.createRadialGradient(360, 622, 12, 360, 622, 130);
      shadowGrad.addColorStop(0, effectiveMood === 'night' ? 'rgba(10,14,26,0.52)' : 'rgba(72,48,30,0.28)');
      shadowGrad.addColorStop(1, 'rgba(72,48,30,0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(360, 622, 130, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Paint clean alpha-cutout Kalček standing in the room
      ctx.drawImage(charImg, 96, 118, 528, 528);

      try {
        return canvas.toDataURL('image/png');
      } catch {
        return null;
      }
    },
  }));

  // Ambient emotion particles (crying tears, sleeping Zzz, ecstatic sparkles)
  useEffect(() => {
    if (stage === 'egg') return;
    if (emotion !== 'crying' && emotion !== 'sleeping' && emotion !== 'ecstatic') return;
    const id = window.setInterval(() => {
      if (emotion === 'crying') spawnFx('tear', 1);
      else if (emotion === 'sleeping') spawnFx('zzz', 1);
      else if (emotion === 'ecstatic') spawnFx('sparkle', 1);
    }, 1600);
    return () => window.clearInterval(id);
  }, [emotion, stage, spawnFx]);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ rx: -ny * 4, ry: nx * 5.5, px: -nx * 10, py: -ny * 6 });
  };

  const handleStagePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, px: 0, py: 0 });
    rubStateRef.current.active = false;
  };

  // Direct Drag-to-Pet / Rubbing Interaction on Kalček
  const handleCharPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (asleep) return;
    rubStateRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
      totalDist: 0,
      stepDist: 0,
      suppressNextClick: false,
    };
  };

  const handleCharPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rs = rubStateRef.current;
    if (!rs.active || asleep) return;
    const dx = e.clientX - rs.lastX;
    const dy = e.clientY - rs.lastY;
    const dist = Math.hypot(dx, dy);
    rs.lastX = e.clientX;
    rs.lastY = e.clientY;
    rs.totalDist += dist;
    rs.stepDist += dist;

    if (rs.totalDist > 22) {
      rs.suppressNextClick = true;
    }

    if (rs.stepDist >= 42) {
      rs.stepDist = 0;
      triggerBounce('pet', 320);
      spawnFx('heart', 1);
      setRubMeter((prev) => {
        const next = Math.min(100, prev + 22);
        if (next >= 100) {
          rs.active = false;
          spawnFx('heart', 5);
          spawnFx('sparkle', 5);
          triggerBounce('jump', 620);
          onRubCombo?.();
          if (rubFadeTimerRef.current) window.clearTimeout(rubFadeTimerRef.current);
          rubFadeTimerRef.current = window.setTimeout(() => setRubMeter(0), 650);
          return 100;
        }
        if (rubFadeTimerRef.current) window.clearTimeout(rubFadeTimerRef.current);
        rubFadeTimerRef.current = window.setTimeout(() => setRubMeter(0), 1500);
        return next;
      });
    }
  };

  const handleCharPointerUp = () => {
    rubStateRef.current.active = false;
  };

  const handleCharacterClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (rubStateRef.current.suppressNextClick) {
      rubStateRef.current.suppressNextClick = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / rect.height;
    let zone: TouchZone = 'belly';
    if (relY < 0.25) zone = 'sprout';
    else if (relY < 0.54) zone = 'head';
    else if (relY < 0.72) zone = 'heart';
    onTouchZone(zone);
  };

  const handlePopBubble = (bubbleId: number) => {
    setPopBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
    spawnFx('sparkle', 2);
    spawnFx('coin', 1);
    onBubblePop?.();
  };

  const anchor = STAGE_ANCHORS[stage];
  const hasDecor = useCallback((id: string) => roomDecor.includes(id), [roomDecor]);

  const heartGlow = useMemo(() => {
    const mapped = HEART_GLOW_MAP[accessories.heartColorId];
    if (mapped) return mapped;
    const item = COSMETIC_CATALOG.find((c) => c.id === accessories.heartColorId);
    return { hex: item?.color || '#FFD166', rgba: 'rgba(255, 209, 102, 0.55)' };
  }, [accessories.heartColorId]);

  const isCustomHeartColor = accessories.heartColorId !== 'heart_gold';

  const transformClass =
    bounceAnim === 'pet'
      ? 'scale-x-[1.06] scale-y-[0.94] translate-y-1.5'
      : bounceAnim === 'eat'
        ? 'scale-x-[1.05] scale-y-[0.95] -translate-y-1'
        : bounceAnim === 'jump'
          ? '-translate-y-11 scale-[1.05]'
          : bounceAnim === 'wave'
            ? '-rotate-3 scale-[1.03]'
            : bounceAnim === 'wiggle'
              ? 'rotate-2 scale-[1.02]'
              : emotion === 'curious'
                ? 'rotate-[2.5deg]'
                : '';

  const idleMotionClass =
    bounceAnim === 'dance'
      ? 'animate-[sproxiDance_0.55s_ease-in-out_infinite]'
      : emotion === 'sick'
        ? 'animate-[sproxiShiver_0.36s_ease-in-out_infinite]'
        : emotion === 'sleeping' || emotion === 'sleepy'
          ? 'animate-[sproxiSleepBreathe_4.2s_ease-in-out_infinite]'
          : emotion === 'ecstatic' || emotion === 'proud'
            ? 'animate-[sproxiHappyBob_1.8s_ease-in-out_infinite]'
            : emotion === 'crying' || emotion === 'sad'
              ? 'animate-[sproxiSniffle_2.8s_ease-in-out_infinite]'
              : 'animate-[sproxiBreathe_3.4s_ease-in-out_infinite]';

  const roomBgFilter =
    effectiveMood === 'night'
      ? 'brightness(0.46) contrast(1.12) saturate(0.82) hue-rotate(-10deg)'
      : effectiveMood === 'golden'
        ? 'sepia(0.14) saturate(1.18) brightness(0.97) contrast(1.03)'
        : effectiveMood === 'morning'
          ? 'brightness(1.04) saturate(1.05) hue-rotate(-4deg)'
          : 'brightness(1.01) saturate(1.06) contrast(1.02)';

  const charFilter =
    isNight
      ? 'brightness(0.84) contrast(1.08) saturate(1.04) drop-shadow(0 12px 22px rgba(10,14,30,0.42))'
      : effectiveMood === 'golden'
        ? 'sepia(0.08) saturate(1.1) brightness(1.0) contrast(1.04) drop-shadow(0 10px 18px rgba(102,64,34,0.2))'
        : effectiveMood === 'morning'
          ? 'brightness(1.02) saturate(1.05) drop-shadow(0 10px 18px rgba(84,62,46,0.18))'
          : 'contrast(1.03) saturate(1.05) drop-shadow(0 10px 18px rgba(84,62,46,0.18))';

  const shadowScale = bounceAnim === 'jump' ? 0.64 : bounceAnim === 'pet' ? 1.1 : 1;

  const showSleepCap =
    stage !== 'egg' && (asleep || (accessories.sleepCap && !accessories.hat));
  const activeHat = stage !== 'egg' && !showSleepCap ? accessories.hat : null;

  const showCottageDecor = roomId === 'cottage';
  const showLightsInRoom = (roomId === 'cottage' || roomId === 'kitchen') && hasDecor('room_lights');

  return (
    <div
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#ECE2D3]"
    >
      {/* 1. Multi-Room Crossfading Storybook Background Layer (with gentle 2.5D parallax) */}
      <div
        className="pointer-events-none absolute -inset-4 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${tilt.px}px, ${tilt.py}px, 0) scale(1.04)`,
        }}
      >
        {ROOM_ORDER.map((rId) => (
          <img
            key={rId}
            ref={(el) => {
              roomImgRefs.current[rId] = el;
            }}
            src={HD_ROOMS[rId]}
            alt={`Kalček room: ${rId}`}
            referrerPolicy="no-referrer"
            draggable={false}
            className={`absolute inset-0 h-full w-full object-cover object-[50%_58%] transition-[opacity,filter] duration-700 select-none ${
              roomId === rId ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ filter: roomBgFilter }}
          />
        ))}

        {/* Dynamic Time-of-Day Atmospheric Overlays */}
        {effectiveMood === 'morning' && (
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background:
                'radial-gradient(ellipse 68% 58% at 50% 22%, rgba(255, 224, 198, 0.36) 0%, rgba(255, 206, 178, 0.08) 52%, transparent 80%)',
            }}
          />
        )}

        {effectiveMood === 'day' && (
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background:
                'linear-gradient(155deg, rgba(255, 248, 224, 0.24) 0%, rgba(255, 244, 214, 0.06) 44%, transparent 72%)',
            }}
          />
        )}

        {effectiveMood === 'golden' && (
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background:
                'radial-gradient(ellipse 80% 65% at 52% 28%, rgba(255, 184, 96, 0.34) 0%, rgba(226, 128, 56, 0.14) 55%, rgba(72, 40, 22, 0.16) 100%)',
            }}
          />
        )}

        {isNight && (
          <>
            <div
              className="absolute inset-0 transition-opacity duration-700"
              style={{
                background:
                  'radial-gradient(ellipse 75% 75% at 50% 55%, rgba(26, 34, 68, 0.26) 0%, rgba(16, 22, 46, 0.64) 80%)',
              }}
            />
            <div
              className="absolute top-[10%] left-1/2 h-[24dvh] w-[min(220px,36vw)] -translate-x-1/2 rounded-t-full"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(182, 210, 255, 0.22) 0%, transparent 72%)',
              }}
            />
          </>
        )}

        {/* Room-Specific Atmospheric Particles (Dust motes, Kitchen steam, Spa mist, Garden petals, Night fireflies) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {AMBIENT_MOTES.map((m) => (
            <span
              key={m.id}
              className="absolute rounded-full"
              style={{
                left: `${m.x}%`,
                top: `${m.y}%`,
                width: `${roomId === 'garden' && !isNight ? m.size + 2 : m.size}px`,
                height: `${roomId === 'garden' && !isNight ? m.size : m.size}px`,
                backgroundColor: isNight
                  ? '#FFE58F'
                  : roomId === 'garden'
                    ? m.id % 2 === 0
                      ? '#FFD9EC'
                      : '#FFF4C8'
                    : roomId === 'bath'
                      ? 'rgba(225, 248, 255, 0.85)'
                      : '#FFF7DA',
                boxShadow: isNight
                  ? '0 0 12px 3px rgba(255, 224, 122, 0.65)'
                  : roomId === 'bath'
                    ? '0 0 10px 2px rgba(180, 232, 245, 0.45)'
                    : '0 0 8px 2px rgba(255, 244, 200, 0.45)',
                opacity: isNight ? 0.78 : 0.48,
                animation: `sproxiMoteDrift ${m.dur}s ease-in-out ${m.delay}s infinite`,
              }}
            />
          ))}

          {/* Live Weather Particles (Rain, Spring Petals, Autumn Leaves, Snowfall) */}
          {weather === 'rain' &&
            WEATHER_DROPS.map((d) => (
              <span
                key={`rain_${d.id}`}
                className="absolute top-0 rounded-full"
                style={{
                  left: `${d.x}%`,
                  width: '2px',
                  height: `${d.len}px`,
                  background: 'linear-gradient(180deg, rgba(185,226,245,0) 0%, rgba(168,218,242,0.85) 100%)',
                  animation: `sproxiRainFall ${d.dur}s linear ${d.delay}s infinite`,
                }}
              />
            ))}

          {(weather === 'blossom' || weather === 'leaves') &&
            WEATHER_FLAKES.map((f) => (
              <span
                key={`leaf_${f.id}`}
                className="absolute top-0"
                style={{
                  left: `${f.x}%`,
                  width: `${f.size + 2}px`,
                  height: `${Math.round(f.size * 0.72)}px`,
                  borderRadius: weather === 'blossom' ? '70% 30% 65% 35%' : '80% 10% 80% 10%',
                  backgroundColor:
                    weather === 'blossom'
                      ? f.id % 2 === 0
                        ? '#FFB7D5'
                        : '#FFD9E8'
                      : f.id % 3 === 0
                        ? '#E07A38'
                        : f.id % 3 === 1
                          ? '#E8AE3B'
                          : '#C95A3A',
                  animation: `sproxiPetalFall ${f.dur}s ease-in-out ${f.delay}s infinite`,
                }}
              />
            ))}

          {weather === 'snow' &&
            WEATHER_FLAKES.map((f) => (
              <span
                key={`snow_${f.id}`}
                className="absolute top-0 rounded-full bg-white"
                style={{
                  left: `${f.x}%`,
                  width: `${Math.max(4, f.size - 2)}px`,
                  height: `${Math.max(4, f.size - 2)}px`,
                  boxShadow: '0 0 8px rgba(255,255,255,0.8)',
                  animation: `sproxiSnowFall ${f.dur}s linear ${f.delay}s infinite`,
                }}
              />
            ))}

          {/* Royal Aurora Stage Shimmer when activated */}
          {auroraActive && (
            <div
              className="absolute inset-0 opacity-30"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(112, 232, 212, 0.42) 0%, rgba(168, 132, 255, 0.25) 42%, transparent 72%)',
                animation: 'sproxiAuroraShift 8s ease-in-out infinite',
              }}
            />
          )}

          {/* Kitchen warm hearth & copper-pot steam wisps */}
          {roomId === 'kitchen' && (
            <div
              className={`absolute top-[42%] left-[44%] transition-opacity duration-500 ${
                kettleSteaming ? 'opacity-95' : 'opacity-55'
              }`}
            >
              <span className="block h-10 w-7 rounded-full bg-[#FFE2B3]/45 blur-md animate-[sproxiMoteDrift_3.4s_ease-in-out_infinite]" />
              <span className="mt-1 ml-2 block h-8 w-5 rounded-full bg-white/35 blur-md animate-[sproxiMoteDrift_4.1s_ease-in-out_0.7s_infinite]" />
            </div>
          )}

          {/* Botanical Spa soft rising steam mist over the turquoise onsen tub on left-back */}
          {roomId === 'bath' && (
            <div className="absolute top-[50%] left-[18%] opacity-55">
              <span className="block h-12 w-36 rounded-full bg-white/45 blur-xl animate-[sproxiMoteDrift_5.2s_ease-in-out_infinite]" />
            </div>
          )}

          {/* Attic Loft Bedroom gentle warm lantern shimmer */}
          {roomId === 'bedroom' && (
            <div className="absolute top-[46%] right-[18%] opacity-45">
              <span className="block h-20 w-20 rounded-full bg-[#FFD98E]/45 blur-2xl animate-[sproxiTwinkle_3.6s_ease-in-out_infinite]" />
            </div>
          )}
        </div>
      </div>

      {/* Room-Aware Interactive Window / Sky Hotspot — tap to cycle morning / day / golden / night */}
      {onCycleRoomMood && (
        <button
          type="button"
          onClick={() => {
            onCycleRoomMood();
            spawnFx('sparkle', 2);
          }}
          aria-label={
            language === 'sl'
              ? 'Tapni okno ali nebo za menjavo svetlobe'
              : 'Tap window or sky to cycle lighting'
          }
          title={
            language === 'sl'
              ? 'Tapni okno za menjavo časa dneva'
              : 'Tap window to cycle time of day'
          }
          className={
            roomId === 'kitchen'
              ? 'absolute top-[14%] left-[7%] z-10 h-[44dvh] w-[min(220px,26vw)] cursor-pointer rounded-2xl bg-transparent transition-colors hover:bg-white/8 focus:outline-none'
              : roomId === 'bath'
                ? 'absolute top-[8%] right-[6%] z-10 h-[36dvh] w-[min(320px,42vw)] cursor-pointer rounded-3xl bg-transparent transition-colors hover:bg-white/8 focus:outline-none'
                : roomId === 'bedroom'
                  ? 'absolute top-[20%] left-1/2 z-10 h-[26dvh] w-[min(220px,34vw)] -translate-x-1/2 cursor-pointer rounded-full bg-transparent transition-colors hover:bg-white/8 focus:outline-none'
                  : 'absolute top-[11%] left-1/2 z-10 h-[22dvh] w-[min(210px,36vw)] -translate-x-1/2 cursor-pointer rounded-t-full bg-transparent transition-colors hover:bg-white/8 focus:outline-none'
          }
        />
      )}

      {/* Room-Specific Interactive Hotspots: Kitchen Wood-Fired Hearth & Botanical Onsen Pool */}
      {roomId === 'kitchen' && (
        <button
          type="button"
          onClick={() => {
            setKettleSteaming(true);
            spawnFx('sparkle', 4);
            window.setTimeout(() => setKettleSteaming(false), 1800);
          }}
          aria-label={language === 'sl' ? 'Krušna peč' : 'Wood-fired hearth'}
          title={language === 'sl' ? 'Tapni krušno peč za tople iskrice' : 'Tap hearth for cozy embers'}
          className="absolute top-[42%] left-[44%] z-10 h-24 w-24 cursor-pointer rounded-full bg-transparent hover:bg-[#FFD990]/10 focus:outline-none"
        />
      )}

      {roomId === 'bath' && (
        <button
          type="button"
          onClick={() => spawnInteractiveBubbles(7)}
          aria-label={language === 'sl' ? 'Termalni bazenček s peno' : 'Steaming onsen spa tub'}
          title={language === 'sl' ? 'Tapni bazenček za milne mehurčke!' : 'Tap spa pool for soap bubbles!'}
          className="absolute top-[54%] left-[8%] z-10 h-24 w-[min(240px,34vw)] cursor-pointer rounded-3xl bg-transparent hover:bg-white/10 focus:outline-none"
        />
      )}

      {/* 2. Live Interactive Room Decor Layer (Shown in Cottage + Fairy Lights in Kitchen) */}
      {showLightsInRoom && (
        <button
          type="button"
          onClick={() => {
            setLightsTwinkle((v) => !v);
            spawnFx('sparkle', 3);
          }}
          aria-label={language === 'sl' ? 'Pravljične lučke' : 'Fairy string lights'}
          className="absolute top-[6%] left-1/2 z-10 w-[min(680px,96vw)] -translate-x-1/2 cursor-pointer bg-transparent focus:outline-none"
        >
          <svg viewBox="0 0 600 95" className="h-auto w-full overflow-visible drop-shadow-sm">
            <path
              d="M 10 14 Q 155 72 300 44 Q 445 18 590 66"
              fill="none"
              stroke={isNight ? '#5C4D42' : '#7A6352'}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {[
              { x: 56, y: 31 },
              { x: 118, y: 47 },
              { x: 184, y: 52 },
              { x: 252, y: 48 },
              { x: 324, y: 41 },
              { x: 396, y: 37 },
              { x: 468, y: 42 },
              { x: 536, y: 54 },
            ].map((b, i) => (
              <g key={i} transform={`translate(${b.x}, ${b.y})`}>
                <circle
                  r={isNight ? 18 : 13}
                  fill="rgba(255, 224, 130, 0.35)"
                  className={
                    lightsTwinkle
                      ? 'animate-[sproxiTwinkle_1.1s_ease-in-out_infinite]'
                      : 'animate-[sproxiTwinkle_2.8s_ease-in-out_infinite]'
                  }
                  style={{ animationDelay: `${i * 0.25}s` }}
                />
                <rect x="-2.5" y="-2" width="5" height="4" rx="1" fill="#6E5746" />
                <ellipse
                  cx="0"
                  cy="6"
                  rx="4.8"
                  ry="6.5"
                  fill={i % 2 === 0 ? '#FFE28A' : '#FFF4C8'}
                  stroke="#D99B26"
                  strokeWidth="0.9"
                />
              </g>
            ))}
          </svg>
        </button>
      )}

      {showCottageDecor && hasDecor('room_mobile') && (
        <div className="pointer-events-none absolute top-[6%] left-[18%] z-10 w-[min(120px,24vw)] origin-top animate-[sproxiMobileSway_5.2s_ease-in-out_infinite] sm:left-[26%]">
          <svg viewBox="0 0 120 135" className="h-auto w-full drop-shadow-md">
            <line x1="60" y1="0" x2="60" y2="30" stroke="#9C7A5B" strokeWidth="2" />
            <path d="M 18 32 Q 60 22 102 32" fill="none" stroke="#B68B61" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="26" y1="31" x2="26" y2="74" stroke="#A88668" strokeWidth="1.4" />
            <path
              d="M 26 74 C 14 78 13 94 26 102 C 39 94 38 78 26 74 Z"
              fill="#7FB35B"
              stroke="#5A873D"
              strokeWidth="1.2"
            />
            <line x1="60" y1="27" x2="60" y2="92" stroke="#A88668" strokeWidth="1.4" />
            <polygon
              points="60,84 64,95 76,95 66,102 70,113 60,106 50,113 54,102 44,95 56,95"
              fill="#FFD166"
              stroke="#D99B26"
              strokeWidth="1.2"
            />
            <line x1="94" y1="31" x2="94" y2="68" stroke="#A88668" strokeWidth="1.4" />
            <path
              d="M 94 68 C 83 72 83 87 94 94 C 105 87 105 72 94 68 Z"
              fill="#97C971"
              stroke="#679647"
              strokeWidth="1.2"
            />
          </svg>
        </div>
      )}

      {showCottageDecor && hasDecor('room_cushion') && (
        <div className="pointer-events-none absolute bottom-[27dvh] left-[max(6%,calc(50%-255px))] z-10 w-[min(126px,26vw)]">
          <svg viewBox="0 0 140 80" className="h-auto w-full drop-shadow-md">
            <ellipse cx="70" cy="64" rx="58" ry="12" fill="rgba(58,42,28,0.22)" />
            <path
              d="M 16 44 C 16 18 124 18 124 44 C 124 66 100 68 70 68 C 40 68 16 66 16 44 Z"
              fill="#86A77A"
              stroke="#5F7E55"
              strokeWidth="2"
            />
            <path
              d="M 28 38 C 46 28 94 28 112 38"
              fill="none"
              stroke="#A9C79D"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.7"
            />
            <circle cx="70" cy="43" r="5" fill="#EBD9B7" stroke="#BFA57B" strokeWidth="1.5" />
          </svg>
        </div>
      )}

      {showCottageDecor && hasDecor('room_plant') && (
        <button
          type="button"
          onClick={() => {
            setPlantRustling(true);
            spawnFx('leaf', 3);
            window.setTimeout(() => setPlantRustling(false), 620);
          }}
          aria-label={language === 'sl' ? 'Lončnica monstera' : 'Potted Monstera plant'}
          className={`absolute bottom-[23dvh] left-[max(2%,calc(50%-305px))] z-10 w-[min(118px,24vw)] cursor-pointer bg-transparent transition-transform duration-300 focus:outline-none ${
            plantRustling ? 'scale-105 -rotate-3' : 'hover:scale-[1.03]'
          }`}
        >
          <svg viewBox="0 0 130 170" className="h-auto w-full drop-shadow-md">
            <ellipse cx="66" cy="156" rx="42" ry="9" fill="rgba(52,38,24,0.24)" />
            <path d="M 65 110 Q 42 78 24 58" stroke="#4D7E3F" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M 65 108 Q 66 64 68 32" stroke="#4D7E3F" strokeWidth="4.5" fill="none" strokeLinecap="round" />
            <path d="M 66 112 Q 92 84 108 62" stroke="#4D7E3F" strokeWidth="4" fill="none" strokeLinecap="round" />
            <ellipse cx="28" cy="54" rx="22" ry="15" transform="rotate(-26 28 54)" fill="#5C944B" stroke="#3F6E33" strokeWidth="1.6" />
            <ellipse cx="68" cy="30" rx="22" ry="26" fill="#6AA856" stroke="#457838" strokeWidth="1.6" />
            <ellipse cx="104" cy="60" rx="21" ry="15" transform="rotate(24 104 60)" fill="#558B46" stroke="#3B6830" strokeWidth="1.6" />
            <path d="M 68 12 L 68 48" stroke="#9AD082" strokeWidth="1.6" opacity="0.7" />
            <path d="M 38 108 L 92 108 L 84 154 C 74 158 56 158 46 154 Z" fill="#C97852" stroke="#9C5638" strokeWidth="2" />
            <rect x="33" y="100" width="64" height="12" rx="5" fill="#D88862" stroke="#9C5638" strokeWidth="2" />
            <path d="M 48 122 L 82 122" stroke="#E9B293" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
          </svg>
        </button>
      )}

      {showCottageDecor && hasDecor('room_lantern') && (
        <button
          type="button"
          onClick={() => {
            setLanternBright((v) => !v);
            spawnFx('sparkle', 2);
          }}
          aria-label={language === 'sl' ? 'Papirnata svetilka' : 'Paper floor lantern'}
          className="absolute right-[max(3%,calc(50%-295px))] bottom-[23dvh] z-10 w-[min(104px,22vw)] cursor-pointer bg-transparent transition-transform hover:scale-[1.03] active:scale-95 focus:outline-none"
        >
          {lanternBright && (
            <div
              className="pointer-events-none absolute -inset-8 rounded-full transition-opacity duration-500"
              style={{
                background: isNight
                  ? 'radial-gradient(circle, rgba(255, 206, 112, 0.52) 0%, rgba(255, 186, 82, 0) 70%)'
                  : 'radial-gradient(circle, rgba(255, 220, 140, 0.34) 0%, rgba(255, 210, 120, 0) 70%)',
              }}
            />
          )}
          <svg viewBox="0 0 110 150" className="relative h-auto w-full drop-shadow-md">
            <ellipse cx="55" cy="138" rx="34" ry="8" fill="rgba(48,34,22,0.24)" />
            <line x1="36" y1="118" x2="29" y2="138" stroke="#7D5233" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="74" y1="118" x2="81" y2="138" stroke="#7D5233" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="55" y1="120" x2="55" y2="140" stroke="#6E462B" strokeWidth="4" strokeLinecap="round" />
            <rect
              x="24"
              y="26"
              width="62"
              height="94"
              rx="28"
              fill={lanternBright ? '#FFF2CC' : '#E7DAC6'}
              stroke="#B88753"
              strokeWidth="2.2"
            />
            <path d="M 27 52 Q 55 58 83 52" fill="none" stroke="#CFA574" strokeWidth="1.4" opacity="0.65" />
            <path d="M 25 74 Q 55 80 85 74" fill="none" stroke="#CFA574" strokeWidth="1.4" opacity="0.65" />
            <path d="M 27 96 Q 55 102 83 96" fill="none" stroke="#CFA574" strokeWidth="1.4" opacity="0.65" />
            {lanternBright && (
              <ellipse cx="55" cy="72" rx="18" ry="26" fill="rgba(255, 206, 98, 0.55)" />
            )}
            <rect x="34" y="21" width="42" height="8" rx="4" fill="#8C5D3B" />
            <rect x="34" y="116" width="42" height="8" rx="4" fill="#8C5D3B" />
          </svg>
        </button>
      )}

      {/* 3. Interactive Clean Alpha-Cutout 2D HD Kalček (Tap OR Drag-to-Pet Rub Combo!) */}
      <div
        onClick={handleCharacterClick}
        onPointerDown={handleCharPointerDown}
        onPointerMove={handleCharPointerMove}
        onPointerUp={handleCharPointerUp}
        onPointerCancel={handleCharPointerUp}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') onTouchZone('heart');
        }}
        aria-label={language === 'sl' ? 'Pobožaj ali počohaj Kalčka' : 'Pet or rub Kalček'}
        className="relative z-20 -mt-12 flex cursor-pointer touch-none flex-col items-center justify-center transition-transform duration-700 ease-out sm:-mt-16"
        style={{
          perspective: '900px',
          transform: `translateX(${strollOffsetX}px)`,
        }}
      >
        {/* Subtle live Rub-to-Pet Love Meter (appears only while actively rubbing Kalček!) */}
        {rubMeter > 0 && (
          <div className="pointer-events-none absolute -top-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl border border-[#FFD166]/60 bg-[#FFFDF8]/95 px-2.5 py-1 shadow-sm">
            <span className="text-xs">💛</span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EDE3D2]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#F2B84B] to-[#6B9B42] transition-all duration-150"
                style={{ width: `${rubMeter}%` }}
              />
            </div>
          </div>
        )}

        {/* Warm heart nightlight glow spill on the rug when night */}
        {isNight && (
          <div
            className="pointer-events-none absolute top-[54%] left-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
            style={{
              background: `radial-gradient(circle, ${heartGlow.rgba} 0%, transparent 72%)`,
            }}
          />
        )}

        <div
          className={`relative transition-transform duration-300 ease-out ${transformClass}`}
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scaleX(${facingFlip})`,
          }}
        >
          {/* Organic breathing / happy bob / dance / shiver wrapper */}
          <div className={`relative ${idleMotionClass}`}>
            <img
              ref={charImgRef}
              src={cutoutUrl}
              alt="Kalček HD"
              referrerPolicy="no-referrer"
              draggable={false}
              className="h-[min(410px,49dvh)] w-[min(410px,49dvh)] max-w-[84vw] object-contain select-none transition-[filter,opacity] duration-300"
              style={{
                filter: charFilter,
                opacity: cutoutReady ? 1 : 0.96,
              }}
            />

            {/* Live Colored Heart Aura Glow Overlay */}
            <div
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-500"
              style={{
                top: anchor.heartTop,
                width: isCustomHeartColor ? '18%' : '14%',
                height: isCustomHeartColor ? '18%' : '14%',
              }}
            >
              <div
                className="h-full w-full rounded-full blur-md"
                style={{
                  background: `radial-gradient(circle, ${heartGlow.hex} 0%, transparent 72%)`,
                  opacity: isCustomHeartColor ? 0.78 : isNight ? 0.58 : 0.25,
                  mixBlendMode: isCustomHeartColor ? 'color' : 'screen',
                }}
              />
              {isCustomHeartColor && (
                <div
                  className="absolute inset-2 rounded-full blur-sm"
                  style={{
                    background: `radial-gradient(circle, ${heartGlow.hex} 0%, transparent 70%)`,
                    opacity: 0.45,
                    mixBlendMode: 'screen',
                  }}
                />
              )}
            </div>

            {/* Flying Food Prop Arc into Kalček's Mouth */}
            {flyingFood && (
              <span
                key={flyingFood.id}
                className="pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 text-4xl drop-shadow-md animate-[sproxiFoodArc_0.82s_cubic-bezier(0.22,1,0.36,1)_forwards]"
                style={{ top: anchor.eyesTop }}
              >
                {flyingFood.emoji}
              </span>
            )}

            {/* ---- LIVE HAND-CRAFTED WEARABLES ---- */}
            {stage !== 'egg' && (
              <>
                {focusActive && (
                  <svg
                    viewBox="0 0 220 150"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 drop-shadow-md"
                    style={{
                      top: `calc(${anchor.headTop} + 1%)`,
                      width: `${56 * anchor.scale}%`,
                    }}
                  >
                    <path
                      d="M 28 92 C 26 20 194 20 192 92"
                      fill="none"
                      stroke="#557D48"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 38 78 C 44 26 176 26 182 78"
                      fill="none"
                      stroke="#E9DEC8"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                    <rect x="10" y="74" width="26" height="44" rx="13" fill="#46683B" stroke="#2F4A27" strokeWidth="2.5" />
                    <rect x="26" y="79" width="10" height="34" rx="5" fill="#F2E7D3" />
                    <rect x="184" y="74" width="26" height="44" rx="13" fill="#46683B" stroke="#2F4A27" strokeWidth="2.5" />
                    <rect x="184" y="79" width="10" height="34" rx="5" fill="#F2E7D3" />
                  </svg>
                )}

                {showSleepCap && (
                  <svg
                    viewBox="0 0 180 110"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 drop-shadow-md"
                    style={{
                      top: `calc(${anchor.headTop} - 4%)`,
                      width: `${46 * anchor.scale}%`,
                    }}
                  >
                    <path
                      d="M 24 84 C 32 34 86 14 146 28 C 122 44 134 62 152 68 C 126 74 114 82 110 86 Z"
                      fill="#4B5B8C"
                      stroke="#344169"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    <circle cx="80" cy="46" r="3.5" fill="#FFE28A" opacity="0.9" />
                    <circle cx="108" cy="36" r="2.8" fill="#FFE28A" opacity="0.85" />
                    <circle cx="58" cy="60" r="2.5" fill="#FFE28A" opacity="0.85" />
                    <rect x="18" y="76" width="102" height="17" rx="8.5" fill="#F6F0E4" stroke="#D5C8B3" strokeWidth="2" />
                    <circle cx="155" cy="68" r="12" fill="#FFF8EA" stroke="#D8CCB8" strokeWidth="2" />
                  </svg>
                )}

                {activeHat === 'hat_beret' && (
                  <svg
                    viewBox="0 0 180 95"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 drop-shadow-md"
                    style={{
                      top: `calc(${anchor.headTop} - 2%)`,
                      width: `${44 * anchor.scale}%`,
                    }}
                  >
                    <ellipse cx="90" cy="70" rx="64" ry="14" fill="rgba(58,36,24,0.22)" />
                    <path
                      d="M 22 64 C 14 28 60 12 104 16 C 148 20 166 42 156 64 C 138 76 42 76 22 64 Z"
                      fill="#D47B62"
                      stroke="#A4543E"
                      strokeWidth="2.8"
                    />
                    <path
                      d="M 46 34 C 72 22 114 22 136 34"
                      fill="none"
                      stroke="#E99E87"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                    <path d="M 90 16 Q 94 4 102 6" fill="none" stroke="#5C8D3E" strokeWidth="4.5" strokeLinecap="round" />
                  </svg>
                )}

                {activeHat === 'hat_sunhat' && (
                  <svg
                    viewBox="0 0 210 100"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 drop-shadow-md"
                    style={{
                      top: `calc(${anchor.headTop} - 2.5%)`,
                      width: `${52 * anchor.scale}%`,
                    }}
                  >
                    <ellipse cx="105" cy="72" rx="94" ry="20" fill="#E9D5A1" stroke="#C5A96A" strokeWidth="2.8" />
                    <path
                      d="M 52 66 C 54 24 156 24 158 66 Z"
                      fill="#F0DFB2"
                      stroke="#C5A96A"
                      strokeWidth="2.6"
                    />
                    <path
                      d="M 51 60 Q 105 70 159 60 L 159 69 Q 105 79 51 69 Z"
                      fill="#76A87E"
                      stroke="#53815A"
                      strokeWidth="1.6"
                    />
                    <circle cx="146" cy="65" r="5.5" fill="#FFF3D4" stroke="#C5A96A" strokeWidth="1.5" />
                  </svg>
                )}

                {activeHat === 'hat_crown' && (
                  <svg
                    viewBox="0 0 180 78"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 drop-shadow-sm"
                    style={{
                      top: `calc(${anchor.headTop} + 0.5%)`,
                      width: `${42 * anchor.scale}%`,
                    }}
                  >
                    <path
                      d="M 24 58 Q 90 70 156 58"
                      fill="none"
                      stroke="#6E9941"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    {[
                      { x: 34, y: 46, rot: -32 },
                      { x: 60, y: 38, rot: -16 },
                      { x: 90, y: 34, rot: 0 },
                      { x: 120, y: 38, rot: 16 },
                      { x: 146, y: 46, rot: 32 },
                    ].map((lf, i) => (
                      <g key={i} transform={`translate(${lf.x}, ${lf.y}) rotate(${lf.rot})`}>
                        <path
                          d="M 0 -18 C 11 -8 10 8 0 14 C -10 8 -11 -8 0 -18 Z"
                          fill={i % 2 === 0 ? '#8BC34A' : '#76AE3D'}
                          stroke="#528226"
                          strokeWidth="1.6"
                        />
                        {i % 2 === 0 && (
                          <circle cx="0" cy="-2" r="4.5" fill="#FFD166" stroke="#D99B26" strokeWidth="1.2" />
                        )}
                      </g>
                    ))}
                  </svg>
                )}

                {accessories.glasses === 'glasses_round' && (
                  <svg
                    viewBox="0 0 190 72"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-xs"
                    style={{
                      top: anchor.eyesTop,
                      width: `${40 * anchor.scale}%`,
                    }}
                  >
                    <circle cx="54" cy="36" r="24" fill="rgba(218, 240, 236, 0.24)" stroke="#4A3C34" strokeWidth="4.2" />
                    <circle cx="136" cy="36" r="24" fill="rgba(218, 240, 236, 0.24)" stroke="#4A3C34" strokeWidth="4.2" />
                    <path d="M 78 34 Q 95 27 112 34" fill="none" stroke="#4A3C34" strokeWidth="4" strokeLinecap="round" />
                    <path d="M 42 26 Q 48 20 56 22" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
                    <path d="M 124 26 Q 130 20 138 22" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.7" />
                  </svg>
                )}

                {accessories.glasses === 'glasses_sun' && (
                  <svg
                    viewBox="0 0 196 72"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-sm"
                    style={{
                      top: anchor.eyesTop,
                      width: `${42 * anchor.scale}%`,
                    }}
                  >
                    <rect x="24" y="16" width="58" height="40" rx="16" fill="#2A3A33" stroke="#EAB84B" strokeWidth="3.5" />
                    <rect x="114" y="16" width="58" height="40" rx="16" fill="#2A3A33" stroke="#EAB84B" strokeWidth="3.5" />
                    <path d="M 82 30 Q 98 24 114 30" fill="none" stroke="#EAB84B" strokeWidth="4" strokeLinecap="round" />
                    <path d="M 36 25 L 52 25" stroke="rgba(255,255,255,0.45)" strokeWidth="3.2" strokeLinecap="round" />
                    <path d="M 126 25 L 142 25" stroke="rgba(255,255,255,0.45)" strokeWidth="3.2" strokeLinecap="round" />
                  </svg>
                )}

                {accessories.neck === 'neck_bowtie' && (
                  <svg
                    viewBox="0 0 120 54"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-sm"
                    style={{
                      top: anchor.neckTop,
                      width: `${19 * anchor.scale}%`,
                    }}
                  >
                    <path d="M 54 27 L 14 10 C 8 18 8 36 14 44 Z" fill="#E07A5F" stroke="#AE543D" strokeWidth="2.6" strokeLinejoin="round" />
                    <path d="M 66 27 L 106 10 C 112 18 112 36 106 44 Z" fill="#E07A5F" stroke="#AE543D" strokeWidth="2.6" strokeLinejoin="round" />
                    <rect x="50" y="17" width="20" height="20" rx="7" fill="#C9644A" stroke="#AE543D" strokeWidth="2.4" />
                  </svg>
                )}

                {accessories.neck === 'neck_scarf' && (
                  <svg
                    viewBox="0 0 180 105"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 drop-shadow-md"
                    style={{
                      top: `calc(${anchor.neckTop} - 2.5%)`,
                      width: `${34 * anchor.scale}%`,
                    }}
                  >
                    <path
                      d="M 118 36 L 136 92 C 138 98 120 102 114 96 L 100 44 Z"
                      fill="#C96F53"
                      stroke="#984C35"
                      strokeWidth="2.4"
                    />
                    <path d="M 106 64 L 128 60" stroke="#F3DFC1" strokeWidth="4.5" strokeLinecap="round" />
                    <path d="M 111 80 L 133 76" stroke="#F3DFC1" strokeWidth="4.5" strokeLinecap="round" />
                    <path
                      d="M 28 24 Q 90 48 152 24 C 158 34 156 46 148 50 Q 90 70 32 50 C 24 46 22 34 28 24 Z"
                      fill="#D57A5E"
                      stroke="#984C35"
                      strokeWidth="2.6"
                    />
                    <path d="M 48 40 Q 90 54 132 40" fill="none" stroke="#F3DFC1" strokeWidth="3.5" strokeDasharray="8 7" strokeLinecap="round" />
                  </svg>
                )}

                {accessories.neck === 'neck_bell' && (
                  <svg
                    viewBox="0 0 160 72"
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-sm"
                    style={{
                      top: `calc(${anchor.neckTop} + 1%)`,
                      width: `${28 * anchor.scale}%`,
                    }}
                  >
                    <path
                      d="M 24 18 Q 80 42 136 18"
                      fill="none"
                      stroke="#6EB5A8"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <circle cx="80" cy="44" r="14" fill="#FFD166" stroke="#C98E1E" strokeWidth="2.5" />
                    <circle cx="80" cy="48" r="3.2" fill="#8C5D11" />
                    <line x1="72" y1="48" x2="88" y2="48" stroke="#8C5D11" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="75" cy="39" r="3" fill="#FFF7D6" opacity="0.85" />
                  </svg>
                )}
              </>
            )}
          </div>

          {/* Floating Tactile Reaction Particles */}
          {particles.map((p) => (
            <span
              key={p.id}
              className="pointer-events-none absolute animate-[sproxiFloatUp_1.35s_ease-out_forwards] text-xl select-none"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
              }}
            >
              {p.kind === 'confetti' ? (
                <span
                  className="inline-block h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: p.color }}
                />
              ) : p.kind === 'heart' ? (
                '💛'
              ) : p.kind === 'sparkle' ? (
                '✨'
              ) : p.kind === 'bubble' ? (
                '🫧'
              ) : p.kind === 'cookie' ? (
                '🍪'
              ) : p.kind === 'tear' ? (
                '💧'
              ) : p.kind === 'leaf' ? (
                '🌿'
              ) : p.kind === 'coin' ? (
                <span className="font-mono-num rounded-full bg-[#FFF7DF] px-1.5 py-0.5 text-xs font-bold text-[#9C6911] shadow-xs">
                  +1 🪙
                </span>
              ) : (
                '💤'
              )}
            </span>
          ))}
        </div>

        {/* Soft Grounded Contact Shadow Directly on the Rug / Meadow Clearing */}
        <div
          className="pointer-events-none -mt-7 h-6 w-44 rounded-full transition-all duration-300"
          style={{
            transform: `scaleX(${shadowScale}) scaleY(${shadowScale})`,
            background: isNight
              ? 'radial-gradient(ellipse, rgba(8,12,24,0.62) 0%, rgba(8,12,24,0) 72%)'
              : 'radial-gradient(ellipse, rgba(78,54,36,0.34) 0%, rgba(78,54,36,0) 72%)',
          }}
        />
      </div>

      {/* 4. Interactive Poppable Soap Bubbles Layer (Tap to Pop for +1 Coin!) */}
      {popBubbles.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
          {popBubbles.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handlePopBubble(b.id)}
              aria-label={language === 'sl' ? 'Poči milni mehurček' : 'Pop soap bubble'}
              className="pointer-events-auto absolute flex cursor-pointer items-center justify-center rounded-full border border-white/80 transition-transform hover:scale-110 active:scale-75"
              style={{
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: `${b.size}px`,
                height: `${b.size}px`,
                background:
                  'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.88) 0%, rgba(190,242,255,0.42) 45%, rgba(255,214,244,0.34) 80%, rgba(255,255,255,0.62) 100%)',
                boxShadow:
                  'inset 0 2px 8px rgba(255,255,255,0.85), 0 4px 12px rgba(90,150,180,0.18)',
                animation: `sproxiBubbleRise ${b.duration}s ease-in ${b.delay}s forwards`,
              }}
            >
              <span className="pointer-events-none absolute top-[18%] left-[22%] h-[22%] w-[28%] -rotate-25 rounded-full bg-white/80" />
            </button>
          ))}
        </div>
      )}

      {/* Organic Keyframes */}
      <style>{`
        @keyframes sproxiBreathe {
          0%, 100% { transform: translateY(0px) scale(1, 1); }
          50% { transform: translateY(-5px) scale(0.992, 1.013); }
        }
        @keyframes sproxiHappyBob {
          0%, 100% { transform: translateY(0px) scale(1.01, 0.99); }
          50% { transform: translateY(-9px) scale(0.985, 1.022); }
        }
        @keyframes sproxiSniffle {
          0%, 100% { transform: translateY(2px) scale(1.01, 0.99); }
          50% { transform: translateY(-2px) scale(0.995, 1.008); }
        }
        @keyframes sproxiSleepBreathe {
          0%, 100% { transform: translateY(3px) scale(1.012, 0.984); }
          50% { transform: translateY(0px) scale(0.994, 1.016); }
        }
        @keyframes sproxiDance {
          0%, 100% { transform: translateY(0px) rotate(-3.5deg) scale(1.01, 0.98); }
          50% { transform: translateY(-10px) rotate(3.5deg) scale(0.98, 1.03); }
        }
        @keyframes sproxiShiver {
          0%, 100% { transform: translateX(-1.6px); }
          50% { transform: translateX(1.6px); }
        }
        @keyframes sproxiFloatUp {
          0% { opacity: 0; transform: translateY(6px) scale(0.7); }
          20% { opacity: 1; transform: translateY(-4px) scale(1.06); }
          100% { opacity: 0; transform: translateY(-40px) scale(0.94); }
        }
        @keyframes sproxiFoodArc {
          0% { opacity: 0; transform: translate(-50%, 110px) scale(0.65) rotate(-14deg); }
          35% { opacity: 1; transform: translate(-50%, 14px) scale(1.18) rotate(8deg); }
          75% { opacity: 1; transform: translate(-50%, 18px) scale(0.92) rotate(-4deg); }
          100% { opacity: 0; transform: translate(-50%, 14px) scale(0.2) rotate(0deg); }
        }
        @keyframes sproxiBubbleRise {
          0% { opacity: 0; transform: translateY(24px) scale(0.7); }
          15% { opacity: 0.95; transform: translateY(0px) scale(1); }
          100% { opacity: 0; transform: translateY(-44dvh) translateX(18px) scale(1.08); }
        }
        @keyframes sproxiMoteDrift {
          0%, 100% { transform: translate3d(0px, 0px, 0) scale(0.9); opacity: 0.28; }
          50% { transform: translate3d(10px, -18px, 0) scale(1.18); opacity: 0.78; }
        }
        @keyframes sproxiMobileSway {
          0%, 100% { transform: rotate(-3deg); }
          50% { transform: rotate(3deg); }
        }
        @keyframes sproxiTwinkle {
          0%, 100% { opacity: 0.22; transform: scale(0.88); }
          50% { opacity: 0.65; transform: scale(1.18); }
        }
      `}</style>
    </div>
  );
});
