import type { SproxiState } from './types';

export function clampStat(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v * 10) / 10));
}

export function toDateKey(ts = Date.now()): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWeekStartKey(ts = Date.now()): string {
  const d = new Date(ts);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return toDateKey(monday.getTime());
}

/**
 * Advances simulation by elapsed hours (capped at 48h for offline catch-up).
 * Exact rates per PDF p. 15:
 * Awake: hunger -4.5/h, joy -4/h, energy -3.5/h, hygiene -2.5/h
 * Asleep: hunger -1.5/h, joy -0.5/h, energy +18/h, hygiene -0.5/h
 * Cozy mode: 40% slower decay (0.6x)
 * Challenge mode: enables hibernation after 48h neglect
 */
export function simulateElapsedTime(state: SproxiState, now = Date.now()): SproxiState {
  const elapsedMs = Math.max(0, now - state.lastTickAt);
  if (elapsedMs < 1000) return state;

  const rawHours = elapsedMs / 3600000;
  const hours = Math.min(48, rawHours);
  const decayScale = state.mode === 'cozy' ? 0.6 : 1.0;

  let hunger = state.hunger;
  let joy = state.joy;
  let energy = state.energy;
  let hygiene = state.hygiene;
  let sick = state.sick;
  let sickSince = state.sickSince;
  let remedyTakenAt = state.remedyTakenAt;
  let coldRiskHours = state.coldRiskHours;
  let hibernating = state.hibernating;
  let asleep = state.asleep;
  let sleepStartedAt = state.sleepStartedAt;
  const memoryEvents = [...state.memoryEvents];

  // Egg stage doesn't decay harshly — stays cozy until hatched!
  if (state.stage !== 'egg' && !hibernating) {
    if (asleep) {
      hunger = clampStat(hunger - 1.5 * hours * decayScale);
      joy = clampStat(joy - 0.5 * hours * decayScale);
      energy = clampStat(energy + 18 * hours);
      hygiene = clampStat(hygiene - 0.5 * hours * decayScale);

      // Check herbal remedy recovery: cures cold after >= 1h sleep
      if (sick && remedyTakenAt && sleepStartedAt) {
        const effectiveSleepStart = Math.max(sleepStartedAt, remedyTakenAt);
        const sleptWithRemedyHours = (now - effectiveSleepStart) / 3600000;
        if (sleptWithRemedyHours >= 1) {
          sick = false;
          sickSince = null;
          remedyTakenAt = null;
          coldRiskHours = 0;
          memoryEvents.push({
            id: `cured_${now}`,
            type: 'cured',
            timestamp: now,
          });
        }
      }
    } else {
      hunger = clampStat(hunger - 4.5 * hours * decayScale);
      joy = clampStat(joy - 4.0 * hours * decayScale);
      energy = clampStat(energy - 3.5 * hours * decayScale);
      hygiene = clampStat(hygiene - 2.5 * hours * decayScale);
    }

    // Cold risk accumulates when hygiene < 25 and energy < 35
    if (!sick && hygiene < 25 && energy < 35) {
      coldRiskHours += hours;
      if (coldRiskHours >= 4) {
        sick = true;
        sickSince = now;
        coldRiskHours = 0;
        memoryEvents.push({
          id: `sick_${now}`,
          type: 'sick',
          timestamp: now,
        });
      }
    } else if (hygiene >= 45 && energy >= 45) {
      coldRiskHours = Math.max(0, coldRiskHours - hours * 0.5);
    }

    // Challenge mode: 48h neglect triggers hibernation (never death!)
    if (state.mode === 'challenge' && rawHours >= 48 && (hunger < 15 || energy < 15)) {
      hibernating = true;
      asleep = false;
      sleepStartedAt = null;
    }
  }

  // Weekly Dew Shield replenishment + Weekly stats rollover
  const currentWeek = getWeekStartKey(now);
  let streakShields = state.streakShields;
  let lastShieldGrantWeek = state.lastShieldGrantWeek;
  let weeklyStats = state.weeklyStats;

  if (lastShieldGrantWeek !== currentWeek) {
    streakShields = Math.min(2, streakShields + 1);
    lastShieldGrantWeek = currentWeek;
  }

  if (weeklyStats.weekStart !== currentWeek) {
    weeklyStats = {
      weekStart: currentWeek,
      focusMinutes: 0,
      habitsCompleted: 0,
      miniGamesPlayed: 0,
      petsCount: 0,
    };
  }

  // Check streak continuity with Dew Shield protection
  let streakDays = state.streakDays;
  let lastActiveDate = state.lastActiveDate;
  const today = toDateKey(now);

  if (lastActiveDate && lastActiveDate !== today) {
    const prevTs = new Date(lastActiveDate + 'T00:00:00').getTime();
    const todayTs = new Date(today + 'T00:00:00').getTime();
    const dayGap = Math.round((todayTs - prevTs) / 86400000);
    if (dayGap === 2 && streakShields > 0) {
      // Missed 1 day — Dew Shield protects streak automatically!
      streakShields -= 1;
      lastActiveDate = today;
    } else if (dayGap > 2 || (dayGap === 2 && streakShields <= 0)) {
      streakDays = 0;
    }
  }

  // Keep last 8 memory events
  const trimmedMemory = memoryEvents.slice(-8);

  return {
    ...state,
    lastTickAt: now,
    hunger,
    joy,
    energy,
    hygiene,
    asleep,
    sleepStartedAt,
    sick,
    sickSince,
    remedyTakenAt,
    coldRiskHours,
    hibernating,
    streakDays,
    lastActiveDate,
    streakShields,
    lastShieldGrantWeek,
    weeklyStats,
    memoryEvents: trimmedMemory,
  };
}
