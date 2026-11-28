import { FirstDayOfWeek, Goal, GoalStep, Language, Note, NoteBlock, NumberStyle } from '../data/models';
import { formatDigits, parseISODate, toISODate } from './dateUtils';

export const KEEP_CARD_COLORS = [
  {
    id: 'default',
    labelAr: 'افتراضي',
    labelDe: 'Standard',
    bgClass: 'bg-white dark:bg-slate-900',
    borderClass: 'border-slate-200/80 dark:border-slate-800',
    swatchClass: 'bg-slate-200 dark:bg-slate-700',
  },
  {
    id: 'amber',
    labelAr: 'ذهبي',
    labelDe: 'Bernstein',
    bgClass: 'bg-amber-50/90 dark:bg-amber-950/35',
    borderClass: 'border-amber-300/70 dark:border-amber-500/35',
    swatchClass: 'bg-amber-500',
  },
  {
    id: 'emerald',
    labelAr: 'أخضر',
    labelDe: 'Smaragd',
    bgClass: 'bg-emerald-50/90 dark:bg-emerald-950/35',
    borderClass: 'border-emerald-300/70 dark:border-emerald-500/35',
    swatchClass: 'bg-emerald-500',
  },
  {
    id: 'sky',
    labelAr: 'سماوي',
    labelDe: 'Himmelblau',
    bgClass: 'bg-sky-50/90 dark:bg-sky-950/35',
    borderClass: 'border-sky-300/70 dark:border-sky-500/35',
    swatchClass: 'bg-sky-500',
  },
  {
    id: 'rose',
    labelAr: 'وردي',
    labelDe: 'Rosa',
    bgClass: 'bg-rose-50/90 dark:bg-rose-950/35',
    borderClass: 'border-rose-300/70 dark:border-rose-500/35',
    swatchClass: 'bg-rose-500',
  },
  {
    id: 'violet',
    labelAr: 'بنفسجي',
    labelDe: 'Violett',
    bgClass: 'bg-violet-50/90 dark:bg-violet-950/35',
    borderClass: 'border-violet-300/70 dark:border-violet-500/35',
    swatchClass: 'bg-violet-500',
  },
] as const;

export function getKeepColorStyle(colorId?: string) {
  return (
    KEEP_CARD_COLORS.find((c) => c.id === colorId) || KEEP_CARD_COLORS[0]
  );
}

/**
 * Computes YYYY-MM from YYYY-MM-DD
 */
export function getMonthKeyFromISO(isoDate: string): string {
  return (isoDate || toISODate(new Date())).slice(0, 7);
}

/**
 * Computes week number (1..53) and week key (YYYY-Wnn) based on user's firstDayOfWeek setting.
 */
export function getWeekNumberAndKey(
  isoDate: string,
  firstDay: FirstDayOfWeek
): { weekNumber: number; weekKey: string; year: number } {
  const dt = parseISODate(isoDate);
  const year = dt.getFullYear();
  const jan1 = new Date(year, 0, 1, 12, 0, 0);
  const startIdx =
    firstDay === 'saturday' ? 6 : firstDay === 'sunday' ? 0 : 1;

  const jan1Offset = (jan1.getDay() - startIdx + 7) % 7;
  const daysSinceJan1 = Math.floor(
    (dt.getTime() - jan1.getTime()) / 86400000
  );
  const weekNumber = Math.max(
    1,
    Math.floor((daysSinceJan1 + jan1Offset) / 7) + 1
  );
  const padded = String(weekNumber).padStart(2, '0');
  return {
    weekNumber,
    weekKey: `${year}-W${padded}`,
    year,
  };
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = (monthKey || '2026-12').split('-');
  const dt = new Date(Number(yStr) || 2026, (Number(mStr) || 12) - 1 + deltaMonths, 1, 12, 0, 0);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftWeekKey(weekKey: string, deltaWeeks: number): string {
  const match = (weekKey || '2026-W48').match(/^(\d{4})-W(\d{1,2})$/);
  if (!match) return '2026-W48';
  let year = Number(match[1]);
  let week = Number(match[2]) + deltaWeeks;
  if (week < 1) {
    year -= 1;
    week = 52 + week;
  } else if (week > 52) {
    year += 1;
    week = week - 52;
  }
  return `${year}-W${String(week).padStart(2, '0')}`;
}

export function formatPeriodKeyLabel(
  scope: Goal['scope'],
  periodKey: string,
  lang: Language,
  numberStyle: NumberStyle = 'auto'
): string {
  if (scope === 'open' || periodKey === 'open') {
    return lang === 'ar' ? 'هدف مفتوح (بدون تاريخ)' : 'Offenes Ziel (ohne Datum)';
  }

  if (scope === 'month') {
    const [yStr, mStr] = periodKey.split('-');
    const mIdx = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
    const monthsAr = [
      'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
    ];
    const monthsDe = [
      'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
      'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
    ];
    const monthName = lang === 'ar' ? monthsAr[mIdx] : monthsDe[mIdx];
    const yearFormatted = formatDigits(yStr || '2026', lang, numberStyle);
    return `${monthName} ${yearFormatted}`;
  }

  if (scope === 'week') {
    const match = periodKey.match(/^(\d{4})-W(\d{1,2})$/);
    if (!match) return formatDigits(periodKey, lang, numberStyle);
    const y = formatDigits(match[1], lang, numberStyle);
    const w = formatDigits(Number(match[2]), lang, numberStyle);
    return lang === 'ar'
      ? `الأسبوع ${w} · ${y}`
      : `KW ${w} · ${y}`;
  }

  return formatDigits(periodKey, lang, numberStyle);
}

/**
 * Calculates progress of a single goal from its GoalSteps AND any linked child goals.
 */
export function calculateGoalProgress(
  goal: Goal,
  allSteps: GoalStep[],
  allGoals: Goal[] = []
): {
  doneSteps: number;
  totalSteps: number;
  linkedDone: number;
  linkedTotal: number;
  fraction: number;
  percent: number;
} {
  const steps = allSteps.filter((s) => s.goalId === goal.id);
  const totalSteps = steps.length;
  const doneSteps = steps.filter((s) => s.done).length;

  const childGoals = allGoals.filter(
    (g) => g.parentGoalId === goal.id && !g.archived
  );
  const linkedTotal = childGoals.length;
  const linkedDone = childGoals.filter((g) => g.done).length;

  if (goal.done) {
    return {
      doneSteps: totalSteps,
      totalSteps,
      linkedDone,
      linkedTotal,
      fraction: 1,
      percent: 100,
    };
  }

  const combinedTotal = totalSteps + linkedTotal;
  const combinedDone = doneSteps + linkedDone;

  if (combinedTotal === 0) {
    return {
      doneSteps: 0,
      totalSteps: 0,
      linkedDone: 0,
      linkedTotal: 0,
      fraction: 0,
      percent: 0,
    };
  }

  const fraction = Math.max(0, Math.min(1, combinedDone / combinedTotal));
  return {
    doneSteps,
    totalSteps,
    linkedDone,
    linkedTotal,
    fraction,
    percent: Math.round(fraction * 100),
  };
}

/**
 * Checks if a note is completely blank (no title and no non-empty blocks).
 */
export function isNoteBlank(title: string, blocks: NoteBlock[]): boolean {
  if (title.trim().length > 0) return false;
  return blocks.every((b) => b.text.trim().length === 0);
}

/**
 * Converts a Note to clean plain text for sharing or copying.
 */
export function noteToPlainText(note: Note): string {
  const lines: string[] = [];
  if (note.title.trim()) {
    lines.push(note.title.trim());
    lines.push('');
  }
  for (const b of note.blocks) {
    const indentPrefix = b.indent === 1 ? '  ' : '';
    if (b.type === 'bullet') {
      lines.push(`${indentPrefix}• ${b.text}`);
    } else if (b.type === 'checkbox') {
      lines.push(`${indentPrefix}${b.done ? '[x]' : '[ ]'} ${b.text}`);
    } else {
      lines.push(`${indentPrefix}${b.text}`);
    }
  }
  return lines.join('\n').trim();
}
