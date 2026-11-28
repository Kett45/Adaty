import { DayEntry, Habit, Slot } from '../data/models';
import { toISODate } from './dateUtils';

export const HABIT_COLORS = [
  { id: 'amber', hex: '#f59e0b', bgClass: 'bg-amber-500', textClass: 'text-amber-500', softBg: 'bg-amber-500/15', borderClass: 'border-amber-500/40' },
  { id: 'emerald', hex: '#10b981', bgClass: 'bg-emerald-500', textClass: 'text-emerald-500', softBg: 'bg-emerald-500/15', borderClass: 'border-emerald-500/40' },
  { id: 'sky', hex: '#0ea5e9', bgClass: 'bg-sky-500', textClass: 'text-sky-500', softBg: 'bg-sky-500/15', borderClass: 'border-sky-500/40' },
  { id: 'rose', hex: '#f43f5e', bgClass: 'bg-rose-500', textClass: 'text-rose-500', softBg: 'bg-rose-500/15', borderClass: 'border-rose-500/40' },
  { id: 'violet', hex: '#8b5cf6', bgClass: 'bg-violet-500', textClass: 'text-violet-500', softBg: 'bg-violet-500/15', borderClass: 'border-violet-500/40' },
  { id: 'orange', hex: '#f97316', bgClass: 'bg-orange-500', textClass: 'text-orange-500', softBg: 'bg-orange-500/15', borderClass: 'border-orange-500/40' },
] as const;

export const HABIT_ICONS = [
  'flame',
  'droplets',
  'book',
  'dumbbell',
  'moon',
  'sun',
  'heart',
  'apple',
  'brain',
  'coffee',
  'footprints',
  'sparkles',
] as const;

export type HabitIconId = (typeof HABIT_ICONS)[number];

/**
 * Checks if a habit applies to a specific YYYY-MM-DD date based on its scope and active state.
 * Also preserves archived habits on past dates if they already have a completed entry on that date.
 */
export function isHabitScheduledForDate(
  habit: Habit,
  dateISO: string,
  entryForDate?: DayEntry
): boolean {
  if (!habit.active) {
    // If archived, only show on dates where the user actually logged an entry in history
    return Boolean(entryForDate && (entryForDate.done || (entryForDate.numberValue && entryForDate.numberValue > 0)));
  }

  if (habit.scope === 'dayOnly') {
    return dateISO === habit.startDate;
  }

  if (habit.scope === 'fromDate') {
    if (dateISO < habit.startDate) return false;
    if (habit.endDate && dateISO > habit.endDate) return false;
    return true;
  }

  if (habit.scope === 'allMonth') {
    if (dateISO < habit.startDate) return false;
    if (habit.endDate && dateISO > habit.endDate) return false;
    return true;
  }

  return true;
}

/**
 * Determines whether a habit entry counts as completed for the day score.
 * - For check habits: entry.done === true
 * - For number habits:
 *   - If targetValue > 0: numberValue >= targetValue (or entry.done if legacy changed type)
 *   - If no targetValue (or 0): numberValue > 0 (or entry.done)
 */
export function isHabitEntryCompleted(
  habit: Habit,
  entry?: DayEntry
): boolean {
  if (!entry) return false;
  if (habit.type === 'check') {
    return Boolean(entry.done || (entry.numberValue && entry.numberValue > 0));
  }
  const val = entry.numberValue ?? 0;
  if (habit.targetValue && habit.targetValue > 0) {
    return val >= habit.targetValue;
  }
  return val > 0 || Boolean(entry.done);
}

/**
 * Computes the progress fraction (0..1) of a single habit on a given date.
 */
export function getHabitProgressFraction(
  habit: Habit,
  entry?: DayEntry
): number {
  if (!entry) return 0;
  if (habit.type === 'check') {
    return isHabitEntryCompleted(habit, entry) ? 1 : 0;
  }
  const val = entry.numberValue ?? 0;
  if (habit.targetValue && habit.targetValue > 0) {
    return Math.max(0, Math.min(1, val / habit.targetValue));
  }
  return val > 0 ? 1 : 0;
}

/**
 * Checks if a time-bound habit's slot window has already passed for today.
 * Window ends at the start time of the next slot in order (or 23:59 for the last slot).
 */
export function isTimeBoundWindowExpired(
  habit: Habit,
  slots: Slot[],
  dateISO: string,
  now: Date
): { expired: boolean; windowEndTime: string } {
  if (habit.timing !== 'timeBound') {
    return { expired: false, windowEndTime: '23:59' };
  }

  const orderedSlots = [...slots].sort((a, b) => a.order - b.order);
  const slotIdx = orderedSlots.findIndex((s) => s.id === habit.slotId);
  const nextSlot =
    slotIdx >= 0 && slotIdx + 1 < orderedSlots.length
      ? orderedSlots[slotIdx + 1]
      : null;

  const windowEndTime = nextSlot ? nextSlot.time : '23:59';
  const todayISO = toISODate(now);

  if (dateISO < todayISO) {
    return { expired: true, windowEndTime };
  }
  if (dateISO > todayISO) {
    return { expired: false, windowEndTime };
  }

  const [endH, endM] = windowEndTime.split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const endMinutes = (endH || 23) * 60 + (endM || 59);

  return {
    expired: nowMinutes > endMinutes,
    windowEndTime,
  };
}

/**
 * Computes overall Day Score for a specific YYYY-MM-DD date.
 */
export function calculateDayScore(
  habits: Habit[],
  entriesForDate: Record<string, DayEntry>,
  dateISO: string
): {
  scheduledCount: number;
  completedCount: number;
  percent: number;
  isPerfectDay: boolean;
} {
  const scheduled = habits.filter((h) =>
    isHabitScheduledForDate(h, dateISO, entriesForDate[h.id])
  );
  const scheduledCount = scheduled.length;
  if (scheduledCount === 0) {
    return {
      scheduledCount: 0,
      completedCount: 0,
      percent: 0,
      isPerfectDay: false,
    };
  }

  let completedCount = 0;
  for (const h of scheduled) {
    if (isHabitEntryCompleted(h, entriesForDate[h.id])) {
      completedCount++;
    }
  }

  const percent = Math.round((completedCount / scheduledCount) * 100);
  return {
    scheduledCount,
    completedCount,
    percent,
    isPerfectDay: scheduledCount > 0 && completedCount === scheduledCount,
  };
}

/**
 * Computes current consecutive streak for a habit up to referenceDateISO.
 */
export function calculateHabitStreak(
  habit: Habit,
  allEntries: DayEntry[],
  referenceDateISO: string
): number {
  const entryMap = new Map<string, DayEntry>();
  for (const e of allEntries) {
    if (e.habitId === habit.id) {
      entryMap.set(e.date, e);
    }
  }

  let streak = 0;
  const [y, m, d] = referenceDateISO.split('-').map(Number);
  const cursor = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);

  for (let i = 0; i < 365; i++) {
    const iso = toISODate(cursor);
    const entry = entryMap.get(iso);
    const scheduled = isHabitScheduledForDate(habit, iso, entry);
    if (!scheduled) {
      break;
    }
    const done = isHabitEntryCompleted(habit, entry);
    if (done) {
      streak++;
    } else {
      // If today is not yet done, check if yesterday had a running streak
      if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}
