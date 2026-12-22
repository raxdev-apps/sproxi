import React, { useEffect, useState } from 'react';
import { CloudRain, Flame, Headphones, Music, Play, Square, Trees, VolumeX } from 'lucide-react';
import { getT } from '../core/i18n';
import { AMBIENT_SOUND_ORDER, type AmbientSoundId } from '../core/soundEngine';
import type { SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';

interface FocusDrawerProps {
  state: SproxiState;
  ambientSound: AmbientSoundId;
  onChangeAmbient: (mode: AmbientSoundId) => void;
  onStartFocus: (minutes: number) => void;
  onCancelFocus: () => void;
  onCompleteFocus: () => void;
  onClose: () => void;
}

export const FocusDrawer: React.FC<FocusDrawerProps> = ({
  state,
  ambientSound,
  onChangeAmbient,
  onStartFocus,
  onCancelFocus,
  onCompleteFocus,
  onClose,
}) => {
  const t = getT(state.language);
  const [selectedMins, setSelectedMins] = useState(state.focus.minutes || 25);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!state.focus.active) return;
    const id = window.setInterval(() => {
      const curr = Date.now();
      setNow(curr);
      if (state.focus.endAt && curr >= state.focus.endAt) {
        onCompleteFocus();
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [state.focus.active, state.focus.endAt, onCompleteFocus]);

  const totalSec = (state.focus.minutes || selectedMins) * 60;
  const remainingSec =
    state.focus.active && state.focus.endAt
      ? Math.max(0, Math.ceil((state.focus.endAt - now) / 1000))
      : selectedMins * 60;

  const minsStr = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secsStr = String(remainingSec % 60).padStart(2, '0');
  const progress = state.focus.active
    ? Math.min(1, Math.max(0, 1 - remainingSec / Math.max(1, totalSec)))
    : 0;

  const projectedCoins = Math.max(8, Math.round(selectedMins * 1.4));
  const projectedXp = Math.max(15, Math.round(selectedMins * 2.4));

  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const renderAmbientIcon = (id: AmbientSoundId, active: boolean) => {
    const cls = `h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#6B9B42]'}`;
    if (id === 'off') return <VolumeX className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#8C7B6E]'}`} />;
    if (id === 'rain') return <CloudRain className={cls} />;
    if (id === 'hearth') return <Flame className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#D97A3E]'}`} />;
    if (id === 'meadow') return <Trees className={cls} />;
    return <Music className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#D99B26]'}`} />;
  };

  return (
    <DrawerShell title={t.focus.title} subtitle={t.focus.subtitle} onClose={onClose}>
      <div className="flex flex-col items-center py-2">
        {/* Progress ring & timestamp countdown */}
        <div className="relative flex h-48 w-48 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180">
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="#E9E1D3"
              strokeWidth="10"
            />
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="#6B9B42"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              style={{ transition: 'stroke-dashoffset 0.35s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <Headphones className="mb-1 h-5 w-5 text-[#6B9B42]" />
            <span className="font-mono-num text-3xl font-bold tracking-tight text-[#3A2D24]">
              {minsStr}:{secsStr}
            </span>
            <span className="mt-1 text-xs font-medium text-[#736255]">
              {state.focus.active
                ? state.language === 'sl'
                  ? 'V fokusu'
                  : 'Focusing'
                : `+${projectedCoins} · +${projectedXp} XP`}
            </span>
          </div>
        </div>

        {/* Preset buttons */}
        {!state.focus.active && (
          <div className="mt-4 grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
            {t.focus.presets.map((p) => (
              <button
                key={p.mins}
                type="button"
                onClick={() => setSelectedMins(p.mins)}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedMins === p.mins
                    ? 'border-[#6B9B42] bg-[#6B9B42] text-white'
                    : 'border-[#3A2D24]/12 bg-white text-[#3A2D24] hover:bg-[#F5EFE4]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Primary CTA */}
        <div className="mt-5 w-full">
          {!state.focus.active ? (
            <button
              type="button"
              onClick={() => onStartFocus(selectedMins)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#3A2D24] px-5 py-3 text-sm font-semibold text-[#FFFDF8] transition-transform active:scale-[0.98] hover:bg-[#524034]"
            >
              <Play className="h-4 w-4 fill-current" />
              {t.focus.startBtn}
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-center text-xs font-semibold text-[#5A8738]">{t.focus.running}</p>
              <button
                type="button"
                onClick={onCancelFocus}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#3A2D24]/15 bg-white px-5 py-2.5 text-sm font-semibold text-[#3A2D24] hover:bg-[#F5EFE4]"
              >
                <Square className="h-4 w-4" />
                {t.focus.finishEarly}
              </button>
            </div>
          )}
        </div>

        {/* Cozy Ambient Soundscapes Picker */}
        <div className="mt-5 w-full rounded-2xl border border-[#3A2D24]/10 bg-[#FAF6EE] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold text-[#3A2D24]">{t.ambient.title}</h3>
            <span className="text-[11px] font-medium text-[#736255]">
              {t.ambient.items[ambientSound]}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#736255]">{t.ambient.subtitle}</p>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {AMBIENT_SOUND_ORDER.map((id) => {
              const active = ambientSound === id && !state.muted;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeAmbient(id)}
                  className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs font-semibold transition-colors ${
                    id === 'chimes' ? 'col-span-2 sm:col-span-1' : ''
                  } ${
                    active
                      ? 'border-[#6B9B42] bg-[#6B9B42] text-white'
                      : 'border-[#3A2D24]/10 bg-white text-[#3A2D24] hover:bg-[#F3ECE0]'
                  }`}
                >
                  {renderAmbientIcon(id, active)}
                  <span className="truncate whitespace-nowrap">{t.ambient.items[id]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-center text-xs leading-relaxed text-[#736255]">
          {t.focus.lockSafeNote}
        </p>
      </div>
    </DrawerShell>
  );
};
