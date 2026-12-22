import React, { useState } from 'react';
import { Check, Moon, Plus, Shield, Trash2 } from 'lucide-react';
import { getT } from '../core/i18n';
import { hasConsecutiveLowMoods } from '../core/state';
import { toDateKey } from '../core/timeSim';
import type { MoodValue, SproxiState } from '../core/types';
import { DrawerShell } from './DrawerShell';

interface HabitsMoodDrawerProps {
  state: SproxiState;
  initialTab?: 'habits' | 'mood';
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (title: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onUpdateBedtime: (enabled: boolean, hour: number, minute: number) => void;
  onLogMood: (mood: MoodValue, note: string) => void;
  onClose: () => void;
}

const MOOD_COLORS: Record<MoodValue, string> = {
  1: '#D97B7B',
  2: '#E3A470',
  3: '#E6BD5A',
  4: '#8BC34A',
  5: '#5A9B59',
};

export const HabitsMoodDrawer: React.FC<HabitsMoodDrawerProps> = ({
  state,
  initialTab = 'habits',
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
  onUpdateBedtime,
  onLogMood,
  onClose,
}) => {
  const t = getT(state.language);
  const [tab, setTab] = useState<'habits' | 'mood'>(initialTab);
  const [newHabit, setNewHabit] = useState('');
  const today = toDateKey();

  const todayMoodEntry = state.moodLog.find((m) => m.date === today);
  const [selectedMood, setSelectedMood] = useState<MoodValue>(todayMoodEntry?.mood ?? 4);
  const [moodNote, setMoodNote] = useState(todayMoodEntry?.note ?? '');

  const doneToday = state.habits.filter((h) => h.completedDates.includes(today)).length;
  const showSupportCard = hasConsecutiveLowMoods(state);

  // Build last 14 days for mood calendar
  const last14Days = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const key = toDateKey(d.getTime());
    const found = state.moodLog.find((m) => m.date === key);
    return {
      key,
      dayNum: d.getDate(),
      mood: found?.mood ?? null,
    };
  });

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newHabit.trim();
    if (!trimmed) return;
    onAddHabit(trimmed);
    setNewHabit('');
  };

  return (
    <DrawerShell
      title={tab === 'habits' ? t.habits.title : t.mood.title}
      subtitle={tab === 'habits' ? t.habits.subtitle : t.mood.privacyNote}
      onClose={onClose}
    >
      {/* Clean segmented tab switcher */}
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[#EFE7DA] p-1">
        <button
          type="button"
          onClick={() => setTab('habits')}
          className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'habits' ? 'bg-white text-[#3A2D24] shadow-xs' : 'text-[#736255] hover:text-[#3A2D24]'
          }`}
        >
          {t.habits.title}
        </button>
        <button
          type="button"
          onClick={() => setTab('mood')}
          className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'mood' ? 'bg-white text-[#3A2D24] shadow-xs' : 'text-[#736255] hover:text-[#3A2D24]'
          }`}
        >
          {t.mood.title}
        </button>
      </div>

      {tab === 'habits' ? (
        <div className="space-y-5">
          {/* Progress + Dew Shield metadata */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#736255]">
            <span className="font-semibold text-[#3A2D24]">
              {t.habits.completedToday(doneToday, state.habits.length)}
            </span>
            <span className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[#6B9B42]" />
              {t.streakDays(state.streakDays)} · {t.dewShields(state.streakShields)}
            </span>
          </div>

          {/* Habits checklist */}
          <div className="space-y-2">
            {state.habits.map((habit) => {
              const checked = habit.completedDates.includes(today);
              const label = state.language === 'sl' ? habit.titleSl : habit.titleEn;
              return (
                <div
                  key={habit.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition-colors ${
                    checked
                      ? 'border-[#6B9B42]/40 bg-[#F1F7E9]'
                      : 'border-[#3A2D24]/10 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggleHabit(habit.id)}
                    className="flex min-h-[36px] flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        checked
                          ? 'border-[#6B9B42] bg-[#6B9B42] text-white'
                          : 'border-[#3A2D24]/25 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        checked ? 'text-[#3C6120] line-through' : 'text-[#3A2D24]'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                  {habit.custom && (
                    <button
                      type="button"
                      onClick={() => onDeleteHabit(habit.id)}
                      aria-label="Delete habit"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-[#736255] hover:bg-[#3A2D24]/8 hover:text-[#B84A39]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add custom habit (up to 8) */}
          {state.habits.length < 8 && (
            <form onSubmit={handleAddHabit} className="flex gap-2">
              <input
                type="text"
                value={newHabit}
                onChange={(e) => setNewHabit(e.target.value)}
                placeholder={t.habits.addPlaceholder}
                maxLength={60}
                className="min-h-[44px] flex-1 rounded-xl border border-[#3A2D24]/14 bg-white px-3.5 text-sm text-[#3A2D24] placeholder:text-[#99897C] focus:border-[#6B9B42] focus:outline-none"
              />
              <button
                type="submit"
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#3A2D24] px-4 text-xs font-semibold text-[#FFFDF8] hover:bg-[#524034] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                {t.habits.addBtn}
              </button>
            </form>
          )}

          <p className="text-xs leading-relaxed text-[#736255]">{t.habits.shieldInfo}</p>

          {/* Bedtime Rhythm */}
          <div className="border-t border-[#3A2D24]/10 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-[#6B9B42]" />
                <span className="font-display text-sm font-bold text-[#3A2D24]">
                  {t.habits.bedtimeTitle}
                </span>
              </div>
              <input
                type="time"
                value={`${String(state.bedtimeHour).padStart(2, '0')}:${String(state.bedtimeMinute).padStart(2, '0')}`}
                onChange={(e) => {
                  const [h, m] = e.target.value.split(':').map(Number);
                  if (!Number.isNaN(h) && !Number.isNaN(m)) {
                    onUpdateBedtime(true, h, m);
                  }
                }}
                className="font-mono-num min-h-[40px] rounded-xl border border-[#3A2D24]/15 bg-white px-3 text-sm font-medium text-[#3A2D24]"
              />
            </div>
            <p className="mt-1.5 text-xs text-[#736255]">{t.habits.bedtimeDesc}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 10-second Mood Check-in */}
          <div>
            <p className="text-sm font-semibold text-[#3A2D24]">{t.mood.prompt}</p>
            <div className="mt-3 grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as MoodValue[]).map((val) => {
                const active = selectedMood === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSelectedMood(val)}
                    className={`flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-center transition-all ${
                      active
                        ? 'border-[#3A2D24] bg-white shadow-xs'
                        : 'border-[#3A2D24]/10 bg-white/75 hover:bg-white'
                    }`}
                  >
                    <span
                      className="h-5 w-5 rounded-full"
                      style={{ backgroundColor: MOOD_COLORS[val] }}
                    />
                    <span className="text-[11px] font-medium leading-tight text-[#3A2D24]">
                      {t.mood.levels[val - 1]}
                    </span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder={t.mood.notePlaceholder}
              maxLength={120}
              className="mt-3 min-h-[44px] w-full rounded-xl border border-[#3A2D24]/14 bg-white px-3.5 text-sm text-[#3A2D24] placeholder:text-[#99897C] focus:border-[#6B9B42] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onLogMood(selectedMood, moodNote)}
              className="mt-3 min-h-[46px] w-full rounded-2xl bg-[#3A2D24] px-4 py-2.5 text-sm font-semibold text-[#FFFDF8] hover:bg-[#524034] active:scale-[0.99]"
            >
              {todayMoodEntry ? t.actions.save : t.mood.logBtn}
            </button>
            {todayMoodEntry && (
              <p className="mt-2 text-center text-xs font-medium text-[#5A8738]">
                {t.mood.loggedToday}
              </p>
            )}
          </div>

          {/* 14-day private calendar */}
          <div className="border-t border-[#3A2D24]/10 pt-4">
            <h3 className="font-display text-sm font-bold text-[#3A2D24]">
              {t.mood.calendarTitle}
            </h3>
            <div className="mt-3 grid grid-cols-7 gap-2">
              {last14Days.map((d) => (
                <div
                  key={d.key}
                  className="flex flex-col items-center gap-1 rounded-xl border border-[#3A2D24]/8 bg-white py-2"
                >
                  <span className="font-mono-num text-[11px] text-[#736255]">{d.dayNum}</span>
                  <span
                    className="h-3.5 w-3.5 rounded-full"
                    style={{
                      backgroundColor: d.mood ? MOOD_COLORS[d.mood] : '#EAE2D6',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Empathetic local helpline card if 3+ consecutive low days */}
          {showSupportCard && (
            <div className="rounded-2xl border border-[#6B9B42]/30 bg-[#F1F7E9] p-4">
              <h4 className="font-display text-sm font-bold text-[#3A2D24]">
                {t.mood.supportTitle}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#544438]">{t.mood.supportBody}</p>
              <p className="mt-2 font-mono-num text-xs font-semibold text-[#3C6120]">
                {t.mood.supportLine}
              </p>
            </div>
          )}
        </div>
      )}
    </DrawerShell>
  );
};
