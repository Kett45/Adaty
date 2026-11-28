import {
  Attachment,
  DayEntry,
  FirstDayOfWeek,
  Habit,
  Language,
  NumberStyle,
} from '../data/models';
import {
  formatDigits,
  getOrderedWeekdays,
  parseISODate,
  toISODate,
} from './dateUtils';
import { getWeekNumberAndKey } from './goalNoteUtils';
import {
  calculateDayScore,
  isHabitEntryCompleted,
  isHabitScheduledForDate,
} from './habitUtils';

export type DayCompletionState =
  | 'good'
  | 'mixed'
  | 'bad'
  | 'empty'
  | 'future';

export interface HabitMarkDot {
  habitId: string;
  color: string;
  done: boolean;
}

export interface CalendarCellData {
  iso: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isFriday: boolean;
  isFuture: boolean;
  isPast: boolean;
  scheduledCount: number;
  completedCount: number;
  percent: number;
  state: DayCompletionState;
  habitMarks: HabitMarkDot[];
}

export interface CalendarWeekRow {
  weekNumber: number;
  weekKey: string;
  startDateISO: string;
  endDateISO: string;
  cells: CalendarCellData[];
}

/**
 * Classifies a day's habit completion state:
 * - future: date is after today (unless allowCheckFutureDays and entries exist)
 * - empty: no habits scheduled for this date
 * - good: >= 80% habits completed (all or almost all)
 * - mixed: 30% .. 79% habits completed
 * - bad: < 30% habits completed on a past or today date
 */
export function evaluateDayCompletion(
  isoDate: string,
  todayISO: string,
  habits: Habit[],
  entriesForDate: Record<string, DayEntry>
): {
  scheduledCount: number;
  completedCount: number;
  percent: number;
  state: DayCompletionState;
  habitMarks: HabitMarkDot[];
} {
  const scheduled = habits
    .filter((h) => isHabitScheduledForDate(h, isoDate, entriesForDate[h.id]))
    .sort((a, b) => a.order - b.order);

  const habitMarks: HabitMarkDot[] = scheduled.slice(0, 6).map((h) => ({
    habitId: h.id,
    color: h.color,
    done: isHabitEntryCompleted(h, entriesForDate[h.id]),
  }));

  const score = calculateDayScore(habits, entriesForDate, isoDate);

  if (score.scheduledCount === 0) {
    return {
      ...score,
      state: isoDate > todayISO ? 'future' : 'empty',
      habitMarks,
    };
  }

  if (isoDate > todayISO && score.completedCount === 0) {
    return {
      ...score,
      state: 'future',
      habitMarks,
    };
  }

  let state: DayCompletionState = 'bad';
  if (score.percent >= 80) {
    state = 'good';
  } else if (score.percent >= 30) {
    state = 'mixed';
  } else {
    state = 'bad';
  }

  return {
    ...score,
    state,
    habitMarks,
  };
}

/**
 * Builds the Google-Calendar-style month grid rows with week numbers.
 * Correctly handles months of 28, 29, 30, 31 days and weeks crossing months or years.
 */
export function buildMonthCalendarGrid(
  monthKey: string, // YYYY-MM
  firstDay: FirstDayOfWeek,
  habits: Habit[],
  allEntries: DayEntry[]
): CalendarWeekRow[] {
  const todayISO = toISODate(new Date());
  const [yStr, mStr] = (monthKey || todayISO.slice(0, 7)).split('-');
  const year = Number(yStr) || 2026;
  const monthIdx = Math.max(0, Math.min(11, (Number(mStr) || 12) - 1));

  // Group entries by date for O(1) lookup
  const entriesByDate: Record<string, Record<string, DayEntry>> = {};
  for (const e of allEntries) {
    if (!entriesByDate[e.date]) {
      entriesByDate[e.date] = {};
    }
    entriesByDate[e.date][e.habitId] = e;
  }

  const firstOfMonth = new Date(year, monthIdx, 1, 12, 0, 0);
  const lastOfMonth = new Date(year, monthIdx + 1, 0, 12, 0, 0);

  const startIdx =
    firstDay === 'saturday' ? 6 : firstDay === 'sunday' ? 0 : 1;

  const firstWeekday = firstOfMonth.getDay();
  const leadingDays = (firstWeekday - startIdx + 7) % 7;

  const gridStart = new Date(firstOfMonth);
  gridStart.setDate(firstOfMonth.getDate() - leadingDays);

  const totalDaysInMonth = lastOfMonth.getDate();
  const totalCellsNeeded = leadingDays + totalDaysInMonth;
  const weekRowsCount = Math.ceil(totalCellsNeeded / 7);

  const rows: CalendarWeekRow[] = [];
  const cursor = new Date(gridStart);

  for (let w = 0; w < weekRowsCount; w++) {
    const cells: CalendarCellData[] = [];

    for (let d = 0; d < 7; d++) {
      const iso = toISODate(cursor);
      const inCurrentMonth =
        cursor.getFullYear() === year && cursor.getMonth() === monthIdx;
      const evalRes = evaluateDayCompletion(
        iso,
        todayISO,
        habits,
        entriesByDate[iso] || {}
      );

      cells.push({
        iso,
        dayNumber: cursor.getDate(),
        inCurrentMonth,
        isToday: iso === todayISO,
        isFriday: cursor.getDay() === 5,
        isFuture: iso > todayISO,
        isPast: iso < todayISO,
        scheduledCount: evalRes.scheduledCount,
        completedCount: evalRes.completedCount,
        percent: evalRes.percent,
        state: evalRes.state,
        habitMarks: evalRes.habitMarks,
      });

      cursor.setDate(cursor.getDate() + 1);
    }

    // Use the dominant or middle day of the week to compute weekNumber & weekKey
    const midCell =
      cells.find((c) => c.inCurrentMonth) || cells[3] || cells[0];
    const { weekNumber, weekKey } = getWeekNumberAndKey(
      midCell.iso,
      firstDay
    );

    rows.push({
      weekNumber,
      weekKey,
      startDateISO: cells[0].iso,
      endDateISO: cells[6].iso,
      cells,
    });
  }

  return rows;
}

/**
 * Builds the 7 days of a week for a given reference date ISO, including habit completion state.
 */
export function buildWeekDaysSummary(
  referenceISO: string,
  firstDay: FirstDayOfWeek,
  lang: Language,
  habits: Habit[],
  allEntries: DayEntry[]
): (CalendarCellData & { shortName: string; fullName: string })[] {
  const todayISO = toISODate(new Date());
  const targetDate = parseISODate(referenceISO);
  const startIdx =
    firstDay === 'saturday' ? 6 : firstDay === 'sunday' ? 0 : 1;

  const diffToStart = (targetDate.getDay() - startIdx + 7) % 7;
  const weekStart = new Date(targetDate);
  weekStart.setDate(targetDate.getDate() - diffToStart);

  const entriesByDate: Record<string, Record<string, DayEntry>> = {};
  for (const e of allEntries) {
    if (!entriesByDate[e.date]) {
      entriesByDate[e.date] = {};
    }
    entriesByDate[e.date][e.habitId] = e;
  }

  const orderedWeekdays = getOrderedWeekdays(firstDay, lang);
  const result: (CalendarCellData & { shortName: string; fullName: string })[] = [];

  for (let i = 0; i < 7; i++) {
    const dt = new Date(weekStart);
    dt.setDate(weekStart.getDate() + i);
    const iso = toISODate(dt);
    const evalRes = evaluateDayCompletion(
      iso,
      todayISO,
      habits,
      entriesByDate[iso] || {}
    );

    result.push({
      iso,
      dayNumber: dt.getDate(),
      inCurrentMonth: dt.getMonth() === targetDate.getMonth(),
      isToday: iso === todayISO,
      isFriday: dt.getDay() === 5,
      isFuture: iso > todayISO,
      isPast: iso < todayISO,
      scheduledCount: evalRes.scheduledCount,
      completedCount: evalRes.completedCount,
      percent: evalRes.percent,
      state: evalRes.state,
      habitMarks: evalRes.habitMarks,
      shortName: orderedWeekdays[i].short,
      fullName: orderedWeekdays[i].full,
    });
  }

  return result;
}

/**
 * Formats byte size into human-readable KB / MB with localized digits.
 */
export function formatFileSize(
  bytes: number,
  lang: Language,
  numberStyle: NumberStyle = 'auto'
): string {
  if (!bytes || bytes <= 0) {
    return formatDigits('0 KB', lang, numberStyle);
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    const rounded = Math.max(1, Math.round(kb));
    const unit = lang === 'ar' ? 'ك.ب' : 'KB';
    return `${formatDigits(rounded, lang, numberStyle)} ${unit}`;
  }
  const mb = (kb / 1024).toFixed(1);
  const unit = lang === 'ar' ? 'م.ب' : 'MB';
  return `${formatDigits(mb, lang, numberStyle)} ${unit}`;
}

/**
 * Determines Attachment['type'] from MIME type or filename extension.
 */
export function detectAttachmentType(
  mimeType: string,
  fileName: string
): Attachment['type'] {
  const mime = (mimeType || '').toLowerCase();
  const lowerName = (fileName || '').toLowerCase();

  if (
    mime.startsWith('image/') ||
    /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(lowerName)
  ) {
    return 'image';
  }
  if (
    mime.startsWith('audio/') ||
    /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(lowerName)
  ) {
    return 'audio';
  }
  if (
    mime.startsWith('video/') ||
    /\.(mp4|webm|mov|mkv|avi)$/i.test(lowerName)
  ) {
    return 'video';
  }
  if (mime === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return 'pdf';
  }
  if (
    mime.startsWith('text/') ||
    /\.(txt|md|csv|json|xml|log)$/i.test(lowerName)
  ) {
    return 'text';
  }
  return 'file';
}

/**
 * Reads a File into a Data URL string safely.
 */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
