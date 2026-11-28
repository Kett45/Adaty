import { DayEntry, Habit } from '../../data/models';
import { addDaysISO, toISODate } from '../../core/dateUtils';
import {
  calculateDayScore,
  isHabitEntryCompleted,
  isHabitScheduledForDate,
} from '../../core/habitUtils';

export type FlameLevel =
  | 'none'
  | 'ember'
  | 'spark'
  | 'normal'
  | 'big'
  | 'blazing'
  | 'legendary';

export type MascotMood =
  | 'happy'
  | 'proud'
  | 'sleepy'
  | 'worried'
  | 'frozen'
  | 'celebrating';

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100] as const;

export interface HabitStreakDetail {
  habitId: string;
  streak: number;
  level: FlameLevel;
  isFrozen: boolean;
  isMeltingToday: boolean;
  isAtRiskToday: boolean;
  hadPreviousHistory: boolean;
  frozenDatesUsed: string[];
  milestoneReachedToday: number | null;
}

export interface FreezeWalletState {
  monthKey: string;
  manualFrozenDatesByHabit: Record<string, string[]>; // habitId -> YYYY-MM-DD[]
  celebratedMilestones: string[]; // `${habitId}_${milestone}_${dateISO}`
}

export interface MonthlyFreezeSummary {
  baseFreezes: number;
  earnedFromPerfectDays: number;
  perfectDaysCount: number;
  totalAvailable: number;
  usedCount: number;
  remainingCount: number;
}

const FREEZE_STORAGE_KEY = 'adaty_streak_freeze_v1';

export function loadFreezeWallet(currentMonthKey: string): FreezeWalletState {
  try {
    const raw = localStorage.getItem(FREEZE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FreezeWalletState;
      if (parsed && typeof parsed === 'object') {
        return {
          monthKey: parsed.monthKey || currentMonthKey,
          manualFrozenDatesByHabit: parsed.manualFrozenDatesByHabit || {},
          celebratedMilestones: Array.isArray(parsed.celebratedMilestones)
            ? parsed.celebratedMilestones
            : [],
        };
      }
    }
  } catch {
    // ignore storage parse error
  }
  return {
    monthKey: currentMonthKey,
    manualFrozenDatesByHabit: {},
    celebratedMilestones: [],
  };
}

export function saveFreezeWallet(state: FreezeWalletState): void {
  try {
    localStorage.setItem(FREEZE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getFlameLevelForStreak(
  streak: number,
  hadPreviousHistory: boolean
): FlameLevel {
  if (streak >= 60) return 'legendary';
  if (streak >= 30) return 'blazing';
  if (streak >= 14) return 'big';
  if (streak >= 7) return 'normal';
  if (streak >= 3) return 'spark';
  if (streak >= 1 || hadPreviousHistory) return 'ember';
  return 'none';
}

export function getMascotArtForState(
  level: FlameLevel,
  mood: MascotMood,
  isFrozen: boolean
): string {
  if (isFrozen || mood === 'frozen') {
    return '/assets/streak/flame_frozen.jpg';
  }
  if (level === 'legendary' || level === 'blazing' || mood === 'celebrating') {
    return '/assets/streak/flame_legendary.jpg';
  }
  if (level === 'ember' || level === 'none' || mood === 'sleepy') {
    return '/assets/streak/flame_ember.jpg';
  }
  return '/assets/streak/flame_hero.jpg';
}

/**
 * Calculates how many streak freezes the user has earned and used in a given YYYY-MM month.
 * Base = 2 freezes/month + 1 bonus freeze per 3 Perfect Days (up to 5 max).
 */
export function calculateMonthlyFreezeSummary(
  monthKey: string,
  habits: Habit[],
  allEntries: DayEntry[],
  wallet: FreezeWalletState,
  todayISO: string
): MonthlyFreezeSummary {
  const entriesByDate: Record<string, Record<string, DayEntry>> = {};
  for (const e of allEntries) {
    if (e.date.startsWith(monthKey)) {
      if (!entriesByDate[e.date]) entriesByDate[e.date] = {};
      entriesByDate[e.date][e.habitId] = e;
    }
  }

  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y || 2026, m || 12, 0).getDate();
  let perfectDaysCount = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${monthKey}-${String(d).padStart(2, '0')}`;
    if (iso > todayISO) break;
    const score = calculateDayScore(habits, entriesByDate[iso] || {}, iso);
    if (score.isPerfectDay) {
      perfectDaysCount++;
    }
  }

  const baseFreezes = 2;
  const earnedFromPerfectDays = Math.min(3, Math.floor(perfectDaysCount / 3));
  const totalAvailable = baseFreezes + earnedFromPerfectDays;

  let usedCount = 0;
  for (const dates of Object.values(wallet.manualFrozenDatesByHabit)) {
    for (const dt of dates) {
      if (dt.startsWith(monthKey)) {
        usedCount++;
      }
    }
  }

  return {
    baseFreezes,
    earnedFromPerfectDays,
    perfectDaysCount,
    totalAvailable,
    usedCount,
    remainingCount: Math.max(0, totalAvailable - usedCount),
  };
}

/**
 * Computes rich streak details for a habit up to referenceDateISO:
 * - Handles month/year boundaries, unscheduled days, mid-streak habit creation,
 *   manual & auto freeze shields (max 2 consecutive freezes), melting state when today is completed after a frozen day,
 *   and ember state when restarting after a broken streak.
 */
export function computeHabitStreakDetail(
  habit: Habit,
  allEntries: DayEntry[],
  referenceDateISO: string,
  wallet: FreezeWalletState,
  autoFreezeAllowanceRemaining = 0
): HabitStreakDetail {
  const entryMap = new Map<string, DayEntry>();
  let totalCompletedEver = 0;

  for (const e of allEntries) {
    if (e.habitId === habit.id) {
      entryMap.set(e.date, e);
      if (isHabitEntryCompleted(habit, e)) {
        totalCompletedEver++;
      }
    }
  }

  const manualFrozenSet = new Set(
    wallet.manualFrozenDatesByHabit[habit.id] || []
  );

  let streak = 0;
  let consecutiveFreezes = 0;
  let autoFreezesLeft = autoFreezeAllowanceRemaining;
  const frozenDatesUsed: string[] = [];

  const todayEntry = entryMap.get(referenceDateISO);
  const completedToday = isHabitEntryCompleted(habit, todayEntry);
  const yesterdayISO = addDaysISO(referenceDateISO, -1);

  for (let i = 0; i < 365; i++) {
    const iso = addDaysISO(referenceDateISO, -i);
    if (iso < habit.startDate) {
      break;
    }

    const entry = entryMap.get(iso);
    const scheduled = isHabitScheduledForDate(habit, iso, entry);
    if (!scheduled) {
      // Not scheduled on this day: skip without breaking streak
      continue;
    }

    const done = isHabitEntryCompleted(habit, entry);
    if (done) {
      streak++;
      consecutiveFreezes = 0;
      continue;
    }

    // If referenceDate (today) is not done yet, check if manually frozen today, else look at yesterday
    if (i === 0) {
      if (manualFrozenSet.has(iso)) {
        frozenDatesUsed.push(iso);
        consecutiveFreezes++;
      }
      continue;
    }

    // Missed a past scheduled day: check if protected by manual freeze or 1-day auto freeze
    const isManuallyFrozen = manualFrozenSet.has(iso);
    if (
      (isManuallyFrozen || (i === 1 && autoFreezesLeft > 0)) &&
      consecutiveFreezes < 2
    ) {
      // Only protect if there are completed days before this missed day
      const prevISO = addDaysISO(iso, -1);
      const prevEntry = entryMap.get(prevISO);
      const prevDone =
        isHabitEntryCompleted(habit, prevEntry) ||
        manualFrozenSet.has(prevISO);
      if (isManuallyFrozen || prevDone) {
        frozenDatesUsed.push(iso);
        consecutiveFreezes++;
        if (!isManuallyFrozen) {
          autoFreezesLeft--;
        }
        continue;
      }
    }

    break;
  }

  const hadPreviousHistory = totalCompletedEver > 0 && streak < 3;
  const level = getFlameLevelForStreak(streak, hadPreviousHistory);

  const isFrozenYesterday = frozenDatesUsed.includes(yesterdayISO);
  const isFrozenToday = frozenDatesUsed.includes(referenceDateISO);
  const isFrozen =
    (isFrozenToday || (isFrozenYesterday && !completedToday)) && streak >= 3;
  const isMeltingToday = isFrozenYesterday && completedToday && streak >= 3;
  const isAtRiskToday = !completedToday && !isFrozenToday && streak >= 3;

  const milestoneReachedToday =
    completedToday &&
    (STREAK_MILESTONES as readonly number[]).includes(streak)
      ? streak
      : null;

  return {
    habitId: habit.id,
    streak,
    level,
    isFrozen,
    isMeltingToday,
    isAtRiskToday,
    hadPreviousHistory,
    frozenDatesUsed,
    milestoneReachedToday,
  };
}
