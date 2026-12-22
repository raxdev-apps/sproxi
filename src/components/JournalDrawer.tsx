import React, { useState } from 'react';
import {
  Award,
  Bath,
  BedDouble,
  BookOpen,
  Check,
  Coins,
  Home,
  Sparkles,
  Trees,
  UtensilsCrossed,
} from 'lucide-react';
import { ROOM_ORDER } from '../core/hdAssets';
import { getT } from '../core/i18n';
import { isBadgeUnlocked, MILESTONE_BADGES } from '../core/state';
import type { BadgeId, Language, MemoryEvent, RoomId, SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';

interface JournalDrawerProps {
  state: SproxiState;
  onClaimBadge: (badgeId: BadgeId) => void;
  onVisitRoom: (roomId: RoomId) => void;
  onClose: () => void;
}

const ROOM_ICONS: Record<RoomId, React.ComponentType<{ className?: string }>> = {
  cottage: Home,
  kitchen: UtensilsCrossed,
  bath: Bath,
  garden: Trees,
  bedroom: BedDouble,
};

function formatRelativeTime(ts: number, lang: Language): string {
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return lang === 'sl' ? 'pravkar' : 'just now';
  if (diffMin < 60) return lang === 'sl' ? `pred ${diffMin} min` : `${diffMin}m ago`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return lang === 'sl' ? `pred ${diffH} h` : `${diffH}h ago`;
  const d = new Date(ts);
  return d.toLocaleDateString(lang === 'sl' ? 'sl-SI' : 'en-US', { day: 'numeric', month: 'short' });
}

function formatMemoryStory(ev: MemoryEvent, state: SproxiState): { icon: string; text: string } {
  const t = getT(state.language);
  const sl = state.language === 'sl';

  switch (ev.type) {
    case 'fed': {
      const foodName = ev.detail && ev.detail in t.foods ? t.foods[ev.detail as keyof typeof t.foods].name : '';
      return {
        icon: '🍲',
        text: sl
          ? `V kuhinji sem užival ob obroku: ${foodName || 'slasten prigrizek'}!`
          : `Enjoyed a delicious meal in the kitchen: ${foodName || 'tasty snack'}!`,
      };
    }
    case 'petted':
      return {
        icon: '💛',
        text:
          ev.detail === 'rub_combo'
            ? sl
              ? 'Tako lepo si me počohal, da je moje srce kar zapelo!'
              : 'Your gentle head rubs made my golden heart sing!'
            : sl
              ? 'Hvala za toplo božanje — takoj sem še bolj vesel.'
              : 'Thank you for the warm pets — my mood brightened right up.',
      };
    case 'comforted':
      return {
        icon: '🤗',
        text: sl
          ? 'Ko mi je bilo težko, si me potolažil in me nežno objel.'
          : 'When I felt down, you comforted me with a gentle hug.',
      };
    case 'bathed':
      return {
        icon: '🫧',
        text: sl
          ? 'Termalna kopel z mehurčki in kamilicami je bila čudovita!'
          : 'The warm herbal bubble bath in the spa was pure bliss!',
      };
    case 'slept':
      return {
        icon: '🌙',
        text: sl
          ? 'Zavil sem se pod toplo odejo v podstrešni spalnici.'
          : 'Tucked myself under the soft quilt in the attic loft.',
      };
    case 'woke_early':
      return {
        icon: '😴',
        text: sl
          ? 'Zbudil sem se malo prezgodaj in še čisto malo godrnjal.'
          : 'Woke up a little early and felt slightly grumpy.',
      };
    case 'focus_done':
      return {
        icon: '🎧',
        text: sl
          ? `Skupaj sva zbrano opravila ${ev.detail || ''} fokusa! Ponosen sem nate.`
          : `We finished ${ev.detail || ''} of deep focus together! So proud of you.`,
      };
    case 'habit_done':
      return {
        icon: '🌱',
        text: sl
          ? 'Odkljukal si dnevno navado — moj kalček kar sije od energije!'
          : 'You checked off a daily habit — my sprout is glowing with energy!',
      };
    case 'mood_logged':
      return {
        icon: '🪞',
        text: sl
          ? 'Zabeležil si svoje počutje v zasebni dnevnik. Lepo, da skrbiš zase.'
          : 'You checked in with your mood today. Glad you take time for yourself.',
      };
    case 'played':
      return {
        icon: '🎮',
        text: sl
          ? 'Na vrtu sva se super zabavala ob mini-igri!'
          : 'We had so much fun playing a mini-game in the garden!',
      };
    case 'evolved': {
      const stageName = ev.detail && ev.detail in t.stages ? t.stages[ev.detail as keyof typeof t.stages] : ev.detail;
      return {
        icon: '✨',
        text: sl
          ? `Velik dan! Zrasel sem v novo razvojno stopnjo: ${stageName}!`
          : `Big day! I grew into a brand-new stage: ${stageName}!`,
      };
    }
    case 'tummy_ache':
      return {
        icon: '🍪',
        text: sl
          ? 'Pojedel sem malce preveč medenih piškotov in me je zašpikalo v trebuščku.'
          : 'Ate a few too many honey cookies and got a tiny tummy ache.',
      };
    case 'sick':
      return {
        icon: '🤒',
        text: sl
          ? 'Ujel me je manjši prehlad — zeliščni napoj in spanec mi bosta pomagala.'
          : 'Caught a tiny cold — herbal remedy and rest will help me recover.',
      };
    case 'cured':
      return {
        icon: '🌿',
        text: sl
          ? 'Spet sem popolnoma zdrav in poln življenja!'
          : 'All better again and bursting with fresh energy!',
      };
    case 'seed_planted':
      return {
        icon: '🌍',
        text: sl
          ? `V najin rodovnik je vzklilo seme prijatelja (${ev.detail || 'Sproxi'})!`
          : `A friend's seed (${ev.detail || 'Sproxi'}) sprouted in our lineage!`,
      };
    default:
      return {
        icon: '✨',
        text: sl ? 'Lep skupni trenutek v hiški.' : 'A cozy moment together at home.',
      };
  }
}

export const JournalDrawer: React.FC<JournalDrawerProps> = ({
  state,
  onClaimBadge,
  onVisitRoom,
  onClose,
}) => {
  const t = getT(state.language);
  const [tab, setTab] = useState<'badges' | 'story'>('badges');

  const claimableCount = MILESTONE_BADGES.filter(
    (b) => isBadgeUnlocked(state, b.id) && !state.claimedBadges.includes(b.id),
  ).length;

  const memories = [...state.memoryEvents].reverse();

  return (
    <DrawerShell title={t.journal.title} subtitle={t.journal.subtitle} onClose={onClose}>
      <div className="space-y-4">
        {/* Spaces Passport Strip */}
        <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#3A2D24]">
              {t.journal.passportTitle}
            </h3>
            <span className="font-mono-num text-xs font-semibold text-[#558430]">
              {t.journal.passportCount(state.visitedRooms.length, ROOM_ORDER.length)}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-5 gap-1.5">
            {ROOM_ORDER.map((rId) => {
              const Icon = ROOM_ICONS[rId];
              const visited = state.visitedRooms.includes(rId);
              const isCurrent = state.roomId === rId;
              return (
                <button
                  key={rId}
                  type="button"
                  onClick={() => {
                    onVisitRoom(rId);
                    onClose();
                  }}
                  className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[10px] font-semibold transition-all active:scale-95 ${
                    isCurrent
                      ? 'border-[#6B9B42] bg-[#F1F7E9] text-[#3C6120]'
                      : visited
                        ? 'border-[#6B9B42]/25 bg-[#FAF6EE] text-[#3A2D24] hover:bg-[#F2EAE0]'
                        : 'border-dashed border-[#3A2D24]/15 bg-[#F8F4EC] text-[#9A8B7E] hover:bg-[#F2EAE0]'
                  }`}
                >
                  {visited && (
                    <span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#6B9B42] text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                  <Icon className="h-4 w-4" />
                  <span className="truncate whitespace-nowrap">{t.rooms[rId]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2-Tab Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EDE4D6] p-1">
          <button
            type="button"
            onClick={() => setTab('badges')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
              tab === 'badges' ? 'bg-[#FFFDF8] text-[#3A2D24] shadow-xs' : 'text-[#736255]'
            }`}
          >
            <Award className="h-3.5 w-3.5 text-[#D99B26]" />
            <span>
              {t.journal.tabBadges}
              {claimableCount > 0 ? ` (${claimableCount})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('story')}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
              tab === 'story' ? 'bg-[#FFFDF8] text-[#3A2D24] shadow-xs' : 'text-[#736255]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-[#6B9B42]" />
            <span>{t.journal.tabStory}</span>
          </button>
        </div>

        {/* Tab 1: 8 Milestone Badges */}
        {tab === 'badges' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {MILESTONE_BADGES.map((badge) => {
              const prog = badge.getProgress(state);
              const unlocked = prog.current >= prog.target;
              const claimed = state.claimedBadges.includes(badge.id);
              const copy = t.journal.badges[badge.id];
              const pct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));

              return (
                <div
                  key={badge.id}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 transition-all ${
                    claimed
                      ? 'border-[#3A2D24]/8 bg-[#F6F1E9]'
                      : unlocked
                        ? 'border-[#6B9B42]/45 bg-[#F3F9EC]'
                        : 'border-[#3A2D24]/10 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-[#3A2D24]">
                        {copy.title}
                      </span>
                      <span className="font-mono-num shrink-0 text-[11px] font-semibold text-[#736255]">
                        {prog.current}/{prog.target}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#736255]">{copy.desc}</p>
                  </div>

                  <div className="mt-3">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#3A2D24]/10">
                      <div
                        className="h-full rounded-full bg-[#6B9B42] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="font-mono-num flex items-center gap-1 text-[11px] font-semibold text-[#8A6110]">
                        <Coins className="h-3.5 w-3.5 text-[#D99B26]" />+{badge.rewardCoins} · +
                        {badge.rewardXp} XP
                      </span>

                      {claimed ? (
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-[#558430]">
                          <Check className="h-3.5 w-3.5" />
                          {t.rituals.done}
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => onClaimBadge(badge.id)}
                          className="min-h-[32px] rounded-xl bg-[#6B9B42] px-3 text-xs font-bold text-white shadow-xs transition-transform hover:bg-[#5B8636] active:scale-95"
                        >
                          {t.rituals.claimReward(badge.rewardCoins)}
                        </button>
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[#C8B9A6]" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Kalček's Personal Storybook Memory Feed */}
        {tab === 'story' && (
          <div className="space-y-2.5">
            {memories.length === 0 ? (
              <div className="rounded-2xl border border-[#3A2D24]/10 bg-white p-6 text-center text-xs text-[#736255]">
                {t.journal.emptyMemories}
              </div>
            ) : (
              memories.map((ev) => {
                const story = formatMemoryStory(ev, state);
                return (
                  <div
                    key={ev.id}
                    className="flex items-start gap-3 rounded-2xl border border-[#3A2D24]/10 bg-white p-3.5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5EFE4] text-lg">
                      {story.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed font-medium text-[#3A2D24]">
                        “{story.text}”
                      </p>
                      <span className="mt-1 block text-[11px] text-[#8E7D6F]">
                        {formatRelativeTime(ev.timestamp, state.language)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </DrawerShell>
  );
};
