import React, { useEffect, useRef, useState } from 'react';
import { Bath, BedDouble, CheckCircle2, Coins, Gift, Home, Mic, Moon, Sparkles, Square, Sun, Trees, UtensilsCrossed } from 'lucide-react';
import { COSMETIC_CATALOG } from '../core/catalog';
import { ROOM_ORDER } from '../core/hdAssets';
import { getT } from '../core/i18n';
import { ensureTodayRituals, isRitualComplete } from '../core/state';
import { toDateKey } from '../core/timeSim';
import type { CosmeticSlot, DailyRitualId, RoomId, SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';

interface CareShopDrawerProps {
  state: SproxiState;
  onBath: () => void;
  onToggleSleep: () => void;
  onClaimChest: (chestIdx: number) => void;
  onClaimRitual: (ritualId: DailyRitualId) => void;
  onSelectRoom: (roomId: RoomId) => void;
  onToggleAutoRoom: () => void;
  onBuyOrEquip: (cosmeticId: string) => void;
  onVoiceEchoPlayed?: () => void;
  onClose: () => void;
}

const SLOTS: CosmeticSlot[] = ['heartColor', 'hat', 'glasses', 'neck', 'room'];

const ROOM_ICONS: Record<RoomId, React.ComponentType<{ className?: string }>> = {
  cottage: Home,
  kitchen: UtensilsCrossed,
  bath: Bath,
  garden: Trees,
  bedroom: BedDouble,
};

const RITUAL_ORDER: DailyRitualId[] = ['feed', 'pet', 'activity'];

export const CareShopDrawer: React.FC<CareShopDrawerProps> = ({
  state,
  onBath,
  onToggleSleep,
  onClaimChest,
  onClaimRitual,
  onSelectRoom,
  onToggleAutoRoom,
  onBuyOrEquip,
  onVoiceEchoPlayed,
  onClose,
}) => {
  const t = getT(state.language);
  const [activeSlot, setActiveSlot] = useState<CosmeticSlot>('heartColor');
  const [voiceState, setVoiceState] = useState<'idle' | 'recording' | 'playing' | 'unsupported'>('idle');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stopTimerRef = useRef<number | null>(null);

  const today = toDateKey();
  const chestClaimed = state.dailyChest.lastClaimDate === today;
  const rituals = ensureTodayRituals(state.dailyRituals);
  const items = COSMETIC_CATALOG.filter((c) => c.slot === activeSlot);

  useEffect(() => {
    return () => {
      if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const stopRecording = () => {
    if (stopTimerRef.current) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const handleToggleVoiceMimic = async () => {
    if (voiceState === 'recording') {
      stopRecording();
      return;
    }
    if (voiceState === 'playing') return;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceState('unsupported');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        if (chunks.length === 0) {
          setVoiceState('idle');
          return;
        }
        try {
          setVoiceState('playing');
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const arrayBuf = await blob.arrayBuffer();
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ctx = new AudioCtx();
          const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
          const src = ctx.createBufferSource();
          src.buffer = decoded;
          // Adorable high-pitched baby Sproxi echo (100% local, zero servers)
          src.playbackRate.value = 1.44;
          src.connect(ctx.destination);
          onVoiceEchoPlayed?.();
          src.onended = () => {
            ctx.close().catch(() => undefined);
            setVoiceState('idle');
          };
          src.start(0);
        } catch {
          setVoiceState('idle');
        }
      };

      recorder.start();
      setVoiceState('recording');
      // Auto-stop after 4.5s for crisp playful replies
      stopTimerRef.current = window.setTimeout(() => {
        stopRecording();
      }, 4500);
    } catch {
      setVoiceState('unsupported');
    }
  };

  return (
    <DrawerShell
      title={t.care.title}
      subtitle={`${t.coinsLabel}: ${state.coins} · ${t.stats.hygiene}: ${Math.round(state.hygiene)}%`}
      onClose={onClose}
    >
      <div className="space-y-5">
        {/* Bath & Sleep primary actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onBath}
            className="flex flex-col items-start justify-between rounded-2xl border border-[#3A2D24]/10 bg-white p-4 text-left transition-all hover:border-[#78B8AD] active:scale-[0.98]"
          >
            <Sparkles className="h-5 w-5 text-[#58A396]" />
            <div className="mt-3">
              <div className="font-display text-sm font-semibold text-[#3A2D24]">
                {t.care.bathBtn}
              </div>
              <div className="mt-0.5 text-xs text-[#736255]">+40 {t.stats.hygiene}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleSleep}
            className={`flex flex-col items-start justify-between rounded-2xl border p-4 text-left transition-all active:scale-[0.98] ${
              state.asleep
                ? 'border-[#3A4366] bg-[#262D47] text-[#FBF7F0]'
                : 'border-[#3A2D24]/10 bg-white text-[#3A2D24] hover:border-[#6B9B42]'
            }`}
          >
            {state.asleep ? (
              <Sun className="h-5 w-5 text-[#FFD166]" />
            ) : (
              <Moon className="h-5 w-5 text-[#6B9B42]" />
            )}
            <div className="mt-3">
              <div className="font-display text-sm font-semibold">
                {state.asleep ? t.actions.wake : t.actions.sleep}
              </div>
              <div className={`mt-0.5 text-xs ${state.asleep ? 'text-white/75' : 'text-[#736255]'}`}>
                +18/h {t.stats.energy}
              </div>
            </div>
          </button>
        </div>

        {/* Playful Voice Echo (Local Web Audio pitch-shift — 0 EUR, private on-device) */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold text-[#3A2D24]">
              {state.language === 'sl' ? 'Govoreči Kalček' : 'Talking Sproxi Echo'}
            </h3>
            <p className="mt-0.5 text-xs text-[#736255]">
              {voiceState === 'unsupported'
                ? state.language === 'sl'
                  ? 'Mikrofon ni dovoljen ali ni na voljo.'
                  : 'Microphone is unavailable or blocked.'
                : voiceState === 'recording'
                  ? state.language === 'sl'
                    ? 'Poslušam... tapni za konec (do 4,5 s)'
                    : 'Listening... tap to stop (up to 4.5s)'
                  : voiceState === 'playing'
                    ? state.language === 'sl'
                      ? 'Kalček ponavlja za tabo!'
                      : 'Sproxi is echoing you back!'
                    : state.language === 'sl'
                      ? 'Povej nekaj in Kalček te ponovi z ljubkim glasom (zasebno na napravi).'
                      : 'Say something and Sproxi repeats it in a cute voice (on-device).'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleVoiceMimic}
            disabled={voiceState === 'playing'}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 ${
              voiceState === 'recording'
                ? 'bg-[#D95D5D] text-white'
                : 'bg-[#F1F7E9] text-[#558430] hover:bg-[#E4F0D6]'
            }`}
            aria-label={state.language === 'sl' ? 'Posnemi glas za Kalčka' : 'Record voice for Sproxi'}
          >
            {voiceState === 'recording' ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}
          </button>
        </div>

        {/* Home Spaces Switcher (Manual + Smart Auto-Room) */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#3A2D24]">
                {t.rooms.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#736255]">{t.rooms.autoDesc}</p>
            </div>
            <button
              type="button"
              onClick={onToggleAutoRoom}
              className={`min-h-[34px] shrink-0 rounded-xl px-2.5 text-[11px] font-semibold transition-colors ${
                state.autoRoomSwitch
                  ? 'bg-[#6B9B42] text-white'
                  : 'bg-[#EDE4D6] text-[#736255]'
              }`}
            >
              {t.rooms.autoLabel}: {state.autoRoomSwitch ? 'ON' : 'OFF'}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {ROOM_ORDER.map((rId) => {
              const Icon = ROOM_ICONS[rId];
              const active = state.roomId === rId;
              return (
                <button
                  key={rId}
                  type="button"
                  onClick={() => onSelectRoom(rId)}
                  className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[11px] font-semibold transition-all active:scale-95 ${
                    active
                      ? 'border-[#6B9B42] bg-[#F1F7E9] text-[#3C6120]'
                      : 'border-[#3A2D24]/10 bg-[#FAF6EE] text-[#5C4C40] hover:bg-[#F2EAE0]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="truncate whitespace-nowrap">{t.rooms[rId]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Rituals (3 Tiny Daily Quests) */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#3A2D24]">
                {t.rituals.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#736255]">{t.rituals.subtitle}</p>
            </div>
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#6B9B42]" />
          </div>

          <div className="mt-3 space-y-2">
            {RITUAL_ORDER.map((rId) => {
              const done = isRitualComplete(rituals, rId);
              const claimed = rituals.claimedIds.includes(rId);
              const rewardCoins = rId === 'activity' ? 30 : 20;
              const progressText =
                rId === 'feed'
                  ? `${Math.min(1, rituals.fedCount)}/1`
                  : rId === 'pet'
                    ? `${Math.min(3, rituals.petCount)}/3`
                    : `${rituals.activityDone ? 1 : 0}/1`;
              return (
                <div
                  key={rId}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                    claimed
                      ? 'border-[#3A2D24]/6 bg-[#F6F1E9]'
                      : done
                        ? 'border-[#6B9B42]/40 bg-[#F3F9EC]'
                        : 'border-[#3A2D24]/8 bg-[#FDFBF7]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-semibold text-[#3A2D24]">
                        {t.rituals.items[rId].title}
                      </span>
                      <span className="font-mono-num text-[11px] font-semibold text-[#736255]">
                        {progressText}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#736255]">{t.rituals.items[rId].target}</p>
                  </div>

                  {claimed ? (
                    <span className="shrink-0 text-[11px] font-semibold text-[#6B9B42]">
                      {t.rituals.done}
                    </span>
                  ) : done ? (
                    <button
                      type="button"
                      onClick={() => onClaimRitual(rId)}
                      className="min-h-[34px] shrink-0 rounded-xl bg-[#6B9B42] px-3 text-xs font-bold text-white shadow-xs transition-transform hover:bg-[#5B8636] active:scale-95"
                    >
                      {t.rituals.claimReward(rewardCoins)}
                    </button>
                  ) : (
                    <span className="font-mono-num shrink-0 text-[11px] font-semibold text-[#8A6110]">
                      +{rewardCoins}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Free Daily Gift Chest */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#3A2D24]">
                {t.care.chestTitle}
              </h3>
              <p className="mt-0.5 text-xs text-[#736255]">{t.care.chestDesc}</p>
            </div>
            <Gift className="h-5 w-5 shrink-0 text-[#D99B26]" />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                disabled={chestClaimed}
                onClick={() => onClaimChest(idx)}
                className={`min-h-[48px] rounded-xl border px-2 py-2 text-xs font-semibold transition-all ${
                  chestClaimed
                    ? 'cursor-default border-[#3A2D24]/8 bg-[#F4EEE4] text-[#9A8B7E]'
                    : 'border-[#E6A92E]/50 bg-[#FDF7E7] text-[#7A540E] hover:bg-[#F8EBCA] active:scale-[0.97]'
                }`}
              >
                {chestClaimed ? t.actions.claimed : `${t.actions.claim} #${idx + 1}`}
              </button>
            ))}
          </div>
        </div>

        {/* Cosmetics Shop */}
        <div className="border-t border-[#3A2D24]/10 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-[#3A2D24]">
              {t.care.shopTitle}
            </h3>
            <span className="font-mono-num flex items-center gap-1 text-xs font-semibold text-[#8A6110]">
              <Coins className="h-3.5 w-3.5 text-[#D99B26]" />
              {state.coins}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-5 gap-1 rounded-xl bg-[#EDE4D6] p-1">
            {SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setActiveSlot(slot)}
                className={`min-h-[36px] truncate whitespace-nowrap rounded-lg px-1.5 py-1 text-[11px] font-semibold transition-colors ${
                  activeSlot === slot
                    ? 'bg-[#FFFDF8] text-[#3A2D24] shadow-xs'
                    : 'text-[#736255] hover:text-[#3A2D24]'
                }`}
              >
                {t.cosmeticSlots[slot]}
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {items.map((item) => {
              const owned = state.ownedCosmetics.includes(item.id);
              const equipped =
                item.slot === 'room'
                  ? state.equippedRoomDecor.includes(item.id)
                  : state.equippedCosmetics[item.slot] === item.id;
              const copy = t.cosmetics[item.id];
              const canAfford = state.coins >= item.cost;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!owned && !canAfford}
                  onClick={() => onBuyOrEquip(item.id)}
                  className={`flex min-h-[78px] flex-col justify-between rounded-2xl border p-3.5 text-left transition-all active:scale-[0.98] ${
                    equipped
                      ? 'border-[#6B9B42] bg-[#F1F7E9]'
                      : 'border-[#3A2D24]/10 bg-white hover:border-[#6B9B42]/45'
                  } ${!owned && !canAfford ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-[#3A2D24]/15"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-display text-sm font-semibold text-[#3A2D24]">
                        {copy?.name || item.id}
                      </span>
                    </div>
                    <span className="font-mono-num text-xs font-semibold">
                      {equipped ? (
                        <span className="text-[#558430]">{t.actions.equipped}</span>
                      ) : owned ? (
                        <span className="text-[#736255]">{t.actions.equip}</span>
                      ) : (
                        <span className="text-[#8A6110]">{item.cost}</span>
                      )}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#736255]">{copy?.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </DrawerShell>
  );
};
