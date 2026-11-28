import {
  DayEntry,
  DayNote,
  FirstDayOfWeek,
  Goal,
  Habit,
  Language,
  Note,
  NumberStyle,
  Slot,
  VoiceNote,
} from '../../data/models';
import {
  formatDigits,
  getOrderedWeekdays,
  parseISODate,
  toISODate,
} from '../../core/dateUtils';
import {
  calculateDayScore,
  calculateHabitStreak,
  isHabitEntryCompleted,
  isHabitScheduledForDate,
} from '../../core/habitUtils';
import { getWeekNumberAndKey } from '../../core/goalNoteUtils';

export interface DailyChartPoint {
  dateISO: string;
  dayNumber: number;
  scheduledCount: number;
  completedCount: number;
  percent: number;
  /** Paper-inspired 2..18 scale (0 if nothing completed) */
  score2To18: number;
  state: 'good' | 'mixed' | 'bad' | 'empty';
  isFuture: boolean;
  isFriday: boolean;
  hasNoteOrVoice: boolean;
}

export interface HabitStatItem {
  habitId: string;
  name: string;
  color: string;
  icon: string;
  scheduledDays: number;
  completedDays: number;
  percent: number;
  longestStreak: number;
}

export interface WeekdayPatternItem {
  weekdayIndex: number;
  shortName: string;
  fullName: string;
  isFriday: boolean;
  scheduledChecks: number;
  completedChecks: number;
  percent: number;
}

export interface SlotPatternItem {
  slotId: string;
  nameAr: string;
  nameDe: string;
  time: string;
  scheduledChecks: number;
  completedChecks: number;
  percent: number;
}

export interface WeekGoalRingItem {
  weekNumber: number;
  weekKey: string;
  startDateISO: string;
  totalGoals: number;
  doneGoals: number;
  percent: number;
  avgHabitPercent: number;
}

export interface MonthlyStatsReport {
  monthKey: string;
  isCurrentMonthSoFar: boolean;
  hasEnoughData: boolean;
  recordedDaysCount: number;
  evaluatedDaysCount: number;
  overallPercent: number;
  averagePaperScore2To18: number;
  perfectDaysCount: number;
  goodDaysCount: number;
  mixedDaysCount: number;
  badDaysCount: number;
  longestStreakOverall: number;
  dailyPoints: DailyChartPoint[];
  bestDays: DailyChartPoint[];
  worstDays: DailyChartPoint[];
  habitStats: HabitStatItem[];
  bestHabit: HabitStatItem | null;
  worstHabit: HabitStatItem | null;
  weekdayPatterns: WeekdayPatternItem[];
  bestWeekday: WeekdayPatternItem | null;
  weakestWeekday: WeekdayPatternItem | null;
  slotPatterns: SlotPatternItem[];
  weakestSlot: SlotPatternItem | null;
  monthGoalsTotal: number;
  monthGoalsDone: number;
  monthGoalsPercent: number;
  weekRings: WeekGoalRingItem[];
  bestWeek: WeekGoalRingItem | null;
  conclusionsAr: string[];
  conclusionsDe: string[];
}

export function computeMonthlyStatsReport(params: {
  monthKey: string;
  habits: Habit[];
  slots: Slot[];
  dayEntries: DayEntry[];
  dayNotes: DayNote[];
  notes: Note[];
  voiceNotes: VoiceNote[];
  goals: Goal[];
  firstDayOfWeek: FirstDayOfWeek;
  language: Language;
  numberStyle: NumberStyle;
  todayISO?: string;
}): MonthlyStatsReport {
  const {
    monthKey,
    habits,
    slots,
    dayEntries,
    dayNotes,
    notes,
    voiceNotes,
    goals,
    firstDayOfWeek,
    language,
    numberStyle,
    todayISO = toISODate(new Date()),
  } = params;

  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || 2026;
  const month = Number(mStr) || 12;
  const daysInMonth = new Date(year, month, 0).getDate();
  const currentMonthKey = todayISO.slice(0, 7);
  const isCurrentMonthSoFar = monthKey === currentMonthKey;

  const entriesByDate: Record<string, Record<string, DayEntry>> = {};
  for (const e of dayEntries) {
    if (e.date.startsWith(monthKey)) {
      if (!entriesByDate[e.date]) entriesByDate[e.date] = {};
      entriesByDate[e.date][e.habitId] = e;
    }
  }

  const noteDatesSet = new Set<string>();
  for (const dn of dayNotes) {
    if (dn.date.startsWith(monthKey) && dn.text.trim()) {
      noteDatesSet.add(dn.date);
    }
  }
  for (const n of notes) {
    if (n.date && n.date.startsWith(monthKey) && !n.archived) {
      noteDatesSet.add(n.date);
    }
  }
  for (const vn of voiceNotes) {
    if (vn.date.startsWith(monthKey)) {
      noteDatesSet.add(vn.date);
    }
  }

  const dailyPoints: DailyChartPoint[] = [];
  let totalScheduledChecks = 0;
  let totalCompletedChecks = 0;
  let recordedDaysCount = 0;
  let evaluatedDaysCount = 0;
  let perfectDaysCount = 0;
  let goodDaysCount = 0;
  let mixedDaysCount = 0;
  let badDaysCount = 0;

  const habitCounters: Record<
    string,
    { scheduled: number; completed: number }
  > = {};
  for (const h of habits) {
    habitCounters[h.id] = { scheduled: 0, completed: 0 };
  }

  const weekdayCounters: Record<
    number,
    { scheduled: number; completed: number }
  > = {
    0: { scheduled: 0, completed: 0 },
    1: { scheduled: 0, completed: 0 },
    2: { scheduled: 0, completed: 0 },
    3: { scheduled: 0, completed: 0 },
    4: { scheduled: 0, completed: 0 },
    5: { scheduled: 0, completed: 0 },
    6: { scheduled: 0, completed: 0 },
  };

  const slotCounters: Record<string, { scheduled: number; completed: number }> =
    {};
  for (const s of slots) {
    slotCounters[s.id] = { scheduled: 0, completed: 0 };
  }

  const weekMap = new Map<
    string,
    {
      weekNumber: number;
      weekKey: string;
      startDateISO: string;
      percentSum: number;
      daysEvaluated: number;
    }
  >();

  for (let d = 1; d <= daysInMonth; d++) {
    const dateISO = `${monthKey}-${String(d).padStart(2, '0')}`;
    const dt = parseISODate(dateISO);
    const weekdayIdx = dt.getDay();
    const isFriday = weekdayIdx === 5;
    const isFuture = dateISO > todayISO;
    const dayMap = entriesByDate[dateISO] || {};

    const score = calculateDayScore(habits, dayMap, dateISO);
    const hasAnyEntry = Object.keys(dayMap).length > 0;
    if (hasAnyEntry || score.completedCount > 0) {
      recordedDaysCount++;
    }

    let state: DailyChartPoint['state'] = 'empty';
    let score2To18 = 0;

    if (!isFuture && score.scheduledCount > 0) {
      evaluatedDaysCount++;
      totalScheduledChecks += score.scheduledCount;
      totalCompletedChecks += score.completedCount;

      if (score.completedCount > 0) {
        score2To18 = Math.max(
          2,
          Math.min(18, Math.round(2 + (score.percent / 100) * 16))
        );
      }

      if (score.isPerfectDay) {
        perfectDaysCount++;
      }
      if (score.percent >= 75) {
        state = 'good';
        goodDaysCount++;
      } else if (score.percent >= 35) {
        state = 'mixed';
        mixedDaysCount++;
      } else {
        state = 'bad';
        badDaysCount++;
      }

      // Per-habit, per-weekday, and per-slot accumulation
      for (const h of habits) {
        const entry = dayMap[h.id];
        if (isHabitScheduledForDate(h, dateISO, entry)) {
          if (!habitCounters[h.id]) {
            habitCounters[h.id] = { scheduled: 0, completed: 0 };
          }
          habitCounters[h.id].scheduled++;
          weekdayCounters[weekdayIdx].scheduled++;
          if (slotCounters[h.slotId]) {
            slotCounters[h.slotId].scheduled++;
          }

          if (isHabitEntryCompleted(h, entry)) {
            habitCounters[h.id].completed++;
            weekdayCounters[weekdayIdx].completed++;
            if (slotCounters[h.slotId]) {
              slotCounters[h.slotId].completed++;
            }
          }
        }
      }
    }

    // Track week bucket
    const wkInfo = getWeekNumberAndKey(dateISO, firstDayOfWeek);
    if (!weekMap.has(wkInfo.weekKey)) {
      weekMap.set(wkInfo.weekKey, {
        weekNumber: wkInfo.weekNumber,
        weekKey: wkInfo.weekKey,
        startDateISO: dateISO,
        percentSum: 0,
        daysEvaluated: 0,
      });
    }
    if (!isFuture && score.scheduledCount > 0) {
      const wkEntry = weekMap.get(wkInfo.weekKey)!;
      wkEntry.percentSum += score.percent;
      wkEntry.daysEvaluated++;
    }

    dailyPoints.push({
      dateISO,
      dayNumber: d,
      scheduledCount: score.scheduledCount,
      completedCount: score.completedCount,
      percent: score.percent,
      score2To18,
      state,
      isFuture,
      isFriday,
      hasNoteOrVoice: noteDatesSet.has(dateISO),
    });
  }

  const overallPercent =
    totalScheduledChecks > 0
      ? Math.round((totalCompletedChecks / totalScheduledChecks) * 100)
      : 0;

  const averagePaperScore2To18 =
    overallPercent > 0
      ? Math.max(2, Math.min(18, Math.round(2 + (overallPercent / 100) * 16)))
      : 0;

  const evaluatedPoints = dailyPoints.filter(
    (p) => !p.isFuture && p.scheduledCount > 0
  );

  const bestDays = [...evaluatedPoints]
    .filter((p) => p.completedCount > 0)
    .sort((a, b) => b.percent - a.percent || b.completedCount - a.completedCount)
    .slice(0, 3);

  const worstDays = [...evaluatedPoints]
    .filter((p) => p.percent < 75)
    .sort((a, b) => a.percent - b.percent)
    .slice(0, 3);

  const refEndISO =
    todayISO.startsWith(monthKey)
      ? todayISO
      : `${monthKey}-${String(daysInMonth).padStart(2, '0')}`;

  const habitStats: HabitStatItem[] = habits
    .map((h) => {
      const counts = habitCounters[h.id] || { scheduled: 0, completed: 0 };
      const pct =
        counts.scheduled > 0
          ? Math.round((counts.completed / counts.scheduled) * 100)
          : 0;
      const streak = calculateHabitStreak(h, dayEntries, refEndISO);
      return {
        habitId: h.id,
        name: h.name,
        color: h.color,
        icon: h.icon,
        scheduledDays: counts.scheduled,
        completedDays: counts.completed,
        percent: pct,
        longestStreak: streak,
      };
    })
    .filter((hs) => hs.scheduledDays > 0)
    .sort((a, b) => b.percent - a.percent || b.longestStreak - a.longestStreak);

  const bestHabit = habitStats.length > 0 ? habitStats[0] : null;
  const worstHabit =
    habitStats.length > 1 ? habitStats[habitStats.length - 1] : null;

  const longestStreakOverall = habitStats.reduce(
    (max, h) => (h.longestStreak > max ? h.longestStreak : max),
    0
  );

  const orderedWeekdaysAr = getOrderedWeekdays(firstDayOfWeek, 'ar');
  const orderedWeekdaysDe = getOrderedWeekdays(firstDayOfWeek, 'de');

  const weekdayPatterns: WeekdayPatternItem[] = orderedWeekdaysAr.map(
    (wd, idx) => {
      const wdDe = orderedWeekdaysDe[idx];
      const cnt = weekdayCounters[wd.index] || { scheduled: 0, completed: 0 };
      const pct =
        cnt.scheduled > 0
          ? Math.round((cnt.completed / cnt.scheduled) * 100)
          : 0;
      return {
        weekdayIndex: wd.index,
        shortName: language === 'ar' ? wd.short : wdDe.short,
        fullName: language === 'ar' ? wd.full : wdDe.full,
        isFriday: wd.isFriday,
        scheduledChecks: cnt.scheduled,
        completedChecks: cnt.completed,
        percent: pct,
      };
    }
  );

  const activeWeekdays = weekdayPatterns.filter((w) => w.scheduledChecks > 0);
  const bestWeekday =
    activeWeekdays.length > 0
      ? [...activeWeekdays].sort((a, b) => b.percent - a.percent)[0]
      : null;
  const weakestWeekday =
    activeWeekdays.length > 1
      ? [...activeWeekdays].sort((a, b) => a.percent - b.percent)[0]
      : null;

  const slotPatterns: SlotPatternItem[] = [...slots]
    .sort((a, b) => a.order - b.order)
    .map((s) => {
      const cnt = slotCounters[s.id] || { scheduled: 0, completed: 0 };
      const pct =
        cnt.scheduled > 0
          ? Math.round((cnt.completed / cnt.scheduled) * 100)
          : 0;
      return {
        slotId: s.id,
        nameAr: s.nameAr,
        nameDe: s.nameDe,
        time: s.time,
        scheduledChecks: cnt.scheduled,
        completedChecks: cnt.completed,
        percent: pct,
      };
    });

  const activeSlots = slotPatterns.filter((s) => s.scheduledChecks > 0);
  const weakestSlot =
    activeSlots.length > 0
      ? [...activeSlots].sort((a, b) => a.percent - b.percent)[0]
      : null;

  // Month Goals & Week Goal Rings
  const monthGoals = goals.filter(
    (g) => g.scope === 'month' && g.periodKey === monthKey && !g.archived
  );
  const monthGoalsTotal = monthGoals.length;
  const monthGoalsDone = monthGoals.filter((g) => g.done).length;
  const monthGoalsPercent =
    monthGoalsTotal > 0
      ? Math.round((monthGoalsDone / monthGoalsTotal) * 100)
      : 0;

  const weekRings: WeekGoalRingItem[] = Array.from(weekMap.values()).map(
    (wk) => {
      const wkGoals = goals.filter(
        (g) => g.scope === 'week' && g.periodKey === wk.weekKey && !g.archived
      );
      const totalGoals = wkGoals.length;
      const doneGoals = wkGoals.filter((g) => g.done).length;
      const percent =
        totalGoals > 0 ? Math.round((doneGoals / totalGoals) * 100) : 0;
      const avgHabitPercent =
        wk.daysEvaluated > 0
          ? Math.round(wk.percentSum / wk.daysEvaluated)
          : 0;
      return {
        weekNumber: wk.weekNumber,
        weekKey: wk.weekKey,
        startDateISO: wk.startDateISO,
        totalGoals,
        doneGoals,
        percent,
        avgHabitPercent,
      };
    }
  );

  const bestWeek =
    weekRings.length > 0
      ? [...weekRings].sort(
          (a, b) =>
            b.avgHabitPercent - a.avgHabitPercent || b.percent - a.percent
        )[0]
      : null;

  const hasEnoughData = recordedDaysCount >= 3 && totalScheduledChecks > 0;

  const conclusionsAr: string[] = [];
  const conclusionsDe: string[] = [];

  if (!hasEnoughData) {
    conclusionsAr.push(
      'بيانات هذا الشهر قليلة حتى الآن — سجّل عاداتك لمدة ٣ أيام على الأقل عشان تظهر استنتاجات دقيقة وحقيقية.'
    );
    conclusionsDe.push(
      'Noch nicht genügend Daten für diesen Monat — erfasse mindestens 3 Tage für verlässliche Erkenntnisse.'
    );
  } else {
    conclusionsAr.push(
      `معدل إنجازك العام هذا الشهر هو ${formatDigits(
        overallPercent,
        'ar',
        numberStyle
      )}٪ مع ${formatDigits(
        perfectDaysCount,
        'ar',
        numberStyle
      )} أيام مثالية (١٠٠٪).`
    );
    conclusionsDe.push(
      `Deine Gesamterfolgsquote liegt bei ${formatDigits(
        overallPercent,
        'de',
        numberStyle
      )}% mit ${formatDigits(
        perfectDaysCount,
        'de',
        numberStyle
      )} perfekten Tagen (100%).`
    );

    if (bestHabit) {
      conclusionsAr.push(
        `أقوى عادة عندك هي "${bestHabit.name}" بنسبة التزام ${formatDigits(
          bestHabit.percent,
          'ar',
          numberStyle
        )}٪.`
      );
      conclusionsDe.push(
        `Deine stärkste Gewohnheit ist „${bestHabit.name}“ mit ${formatDigits(
          bestHabit.percent,
          'de',
          numberStyle
        )}%.`
      );
    }

    if (weakestSlot && weakestSlot.percent < 75) {
      conclusionsAr.push(
        `فترة "${weakestSlot.nameAr}" هي الأضعف حالياً (${formatDigits(
          weakestSlot.percent,
          'ar',
          numberStyle
        )}٪) — تقليل عاداتها أو تقديم تذكيرها هيرفع نتيجتك.`
      );
      conclusionsDe.push(
        `Der Zeitraum „${weakestSlot.nameDe}“ hat die niedrigste Quote (${formatDigits(
          weakestSlot.percent,
          'de',
          numberStyle
        )}%) — eine frühere Erinnerung hilft hier am meisten.`
      );
    }

    if (bestWeekday && weakestWeekday && bestWeekday.weekdayIndex !== weakestWeekday.weekdayIndex) {
      conclusionsAr.push(
        `أفضل أيام أسبوعك هو ${bestWeekday.fullName} (${formatDigits(
          bestWeekday.percent,
          'ar',
          numberStyle
        )}٪)، وأكثر يوم يحتاج انتباه هو ${weakestWeekday.fullName} (${formatDigits(
          weakestWeekday.percent,
          'ar',
          numberStyle
        )}٪).`
      );
      conclusionsDe.push(
        `Dein stärkster Wochentag ist ${bestWeekday.fullName} (${formatDigits(
          bestWeekday.percent,
          'de',
          numberStyle
        )}%), während ${weakestWeekday.fullName} (${formatDigits(
          weakestWeekday.percent,
          'de',
          numberStyle
        )}%) mehr Fokus braucht.`
      );
    }
  }

  return {
    monthKey,
    isCurrentMonthSoFar,
    hasEnoughData,
    recordedDaysCount,
    evaluatedDaysCount,
    overallPercent,
    averagePaperScore2To18,
    perfectDaysCount,
    goodDaysCount,
    mixedDaysCount,
    badDaysCount,
    longestStreakOverall,
    dailyPoints,
    bestDays,
    worstDays,
    habitStats,
    bestHabit,
    worstHabit,
    weekdayPatterns,
    bestWeekday,
    weakestWeekday,
    slotPatterns,
    weakestSlot,
    monthGoalsTotal,
    monthGoalsDone,
    monthGoalsPercent,
    weekRings,
    bestWeek,
    conclusionsAr,
    conclusionsDe,
  };
}
