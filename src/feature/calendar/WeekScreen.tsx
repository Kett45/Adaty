import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Lock,
  Plus,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { DesignCard, SectionHeader } from '../../core/DesignSystem';
import { buildWeekDaysSummary } from '../../core/calendarUtils';
import {
  addDaysISO,
  formatDigits,
  formatTodayHeaderDate,
  parseISODate,
  toISODate,
} from '../../core/dateUtils';
import {
  formatPeriodKeyLabel,
  getWeekNumberAndKey,
} from '../../core/goalNoteUtils';
import { HABIT_COLORS } from '../../core/habitUtils';
import { CompactGoalRow } from '../goals/KeepChecklistComponents';

export const WeekScreen: React.FC = () => {
  const {
    settings,
    habits,
    dayEntries,
    goals,
    selectedDate,
    setSelectedDate,
    goBack,
    openDayScreen,
    openGoalEditor,
    quickAddGoal,
    toggleGoalDone,
    deleteGoalWithUndo,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const todayISO = toISODate(new Date());

  const [quickGoalText, setQuickGoalText] = useState<string>('');

  const { weekKey } = useMemo(
    () => getWeekNumberAndKey(selectedDate, settings.firstDayOfWeek),
    [selectedDate, settings.firstDayOfWeek]
  );

  const weekDays = useMemo(
    () =>
      buildWeekDaysSummary(
        selectedDate,
        settings.firstDayOfWeek,
        settings.language,
        habits,
        dayEntries
      ),
    [
      selectedDate,
      settings.firstDayOfWeek,
      settings.language,
      habits,
      dayEntries,
    ]
  );

  const weekGoals = useMemo(
    () =>
      goals
        .filter(
          (g) => g.scope === 'week' && g.periodKey === weekKey && !g.archived
        )
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return a.order - b.order;
        }),
    [goals, weekKey]
  );

  const doneWeekGoals = weekGoals.filter((g) => g.done).length;
  const weekGoalsPercent =
    weekGoals.length > 0
      ? Math.round((doneWeekGoals / weekGoals.length) * 100)
      : 0;

  const handleShiftWeek = (deltaDays: number) => {
    setSelectedDate(addDaysISO(selectedDate, deltaDays));
  };

  const handleQuickAddWeekGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickGoalText.trim()) return;
    await quickAddGoal(quickGoalText, 'week', weekKey);
    setQuickGoalText('');
  };

  const getHabitHex = (colorId: string) => {
    return HABIT_COLORS.find((c) => c.id === colorId)?.hex || '#f59e0b';
  };

  const firstDayDate = parseISODate(weekDays[0]?.iso || selectedDate);
  const lastDayDate = parseISODate(weekDays[6]?.iso || selectedDate);
  const startInfo = formatTodayHeaderDate(
    firstDayDate,
    settings.language,
    settings.numberStyle
  );
  const endInfo = formatTodayHeaderDate(
    lastDayDate,
    settings.language,
    settings.numberStyle
  );

  return (
    <div className="space-y-4">
      {/* Top Navigation Card */}
      <DesignCard className="p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBack}
            className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
          >
            {isAr ? (
              <ArrowRight className="w-4 h-4" />
            ) : (
              <ArrowLeft className="w-4 h-4" />
            )}
            <span>{t('backBtn')}</span>
          </button>

          <div className="text-center min-w-0">
            <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
              {formatPeriodKeyLabel(
                'week',
                weekKey,
                settings.language,
                settings.numberStyle
              )}
            </h1>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
              {startInfo.dateText} – {endInfo.dateText}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleShiftWeek(-7)}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
              aria-label="Previous week"
            >
              {isAr ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleShiftWeek(7)}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
              aria-label="Next week"
            >
              {isAr ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </DesignCard>

      {/* Week Goals on Top */}
      <DesignCard className="p-3.5 space-y-2.5">
        <SectionHeader
          title={`${t('goalScopeWeek')} (${formatDigits(
            `${doneWeekGoals}/${weekGoals.length}`,
            settings.language,
            settings.numberStyle
          )})`}
          action={
            <div className="flex items-center gap-2">
              <div className="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${weekGoalsPercent}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => openGoalEditor(null, 'week', weekKey)}
                className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center active:scale-95 transition"
                aria-label="New Week Goal"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          }
        />

        <form
          onSubmit={handleQuickAddWeekGoal}
          className="flex items-center gap-1.5"
        >
          <input
            type="text"
            dir="auto"
            value={quickGoalText}
            onChange={(e) => setQuickGoalText(e.target.value)}
            placeholder={t('goalQuickAddPlaceholder')}
            className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 active:scale-95 transition"
            aria-label="Add Week Goal"
          >
            <CornerDownLeft className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>

        {weekGoals.length === 0 ? (
          <p className="text-xs text-slate-400 dark:text-slate-500 py-1 text-center">
            {t('goalEmptyTitle')}
          </p>
        ) : (
          <div className="space-y-1.5 pt-0.5">
            {weekGoals.map((goal) => (
              <CompactGoalRow
                key={goal.id}
                goal={goal}
                onOpenEditor={() => openGoalEditor(goal.id)}
                onToggleDone={() => toggleGoalDone(goal.id)}
                onDelete={() => deleteGoalWithUndo(goal.id)}
              />
            ))}
          </div>
        )}
      </DesignCard>

      {/* 7 Days of the Week Below */}
      <DesignCard className="p-3.5 space-y-2.5">
        <SectionHeader
          title={t('weekDaysSectionTitle')}
          action={
            selectedDate !== todayISO ? (
              <button
                type="button"
                onClick={() => setSelectedDate(todayISO)}
                className="min-h-[32px] px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-extrabold"
              >
                {t('todayBtn')}
              </button>
            ) : undefined
          }
        />

        <div className="space-y-2">
          {weekDays.map((day) => {
            const dt = parseISODate(day.iso);
            const dateInfo = formatTodayHeaderDate(
              dt,
              settings.language,
              settings.numberStyle
            );
            const isLocked =
              (day.isFuture && !settings.allowCheckFutureDays) ||
              (day.isPast && !settings.allowEditPastDays);
            const dayGoalsForDate = goals.filter(
              (g) =>
                g.scope === 'day' && g.periodKey === day.iso && !g.archived
            );
            const doneDayGoals = dayGoalsForDate.filter((g) => g.done).length;

            return (
              <button
                key={day.iso}
                type="button"
                onClick={() => openDayScreen(day.iso)}
                className={`w-full min-h-[58px] rounded-2xl border p-3 flex items-center justify-between gap-3 text-start transition active:scale-[0.99] ${
                  day.isToday
                    ? 'bg-amber-500/12 border-amber-500/60 ring-1 ring-amber-500/50'
                    : day.isFriday
                    ? 'bg-amber-500/5 border-amber-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-800'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        day.state === 'good'
                          ? 'bg-emerald-500'
                          : day.state === 'mixed'
                          ? 'bg-amber-500'
                          : day.state === 'bad' && !day.isFuture
                          ? 'bg-rose-500'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    />
                    <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {day.fullName}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                      · {dateInfo.dateText}
                    </span>
                    {isLocked && (
                      <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                    )}
                  </div>

                  {/* Habit dots + Day Goals count */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {day.habitMarks.length > 0 && (
                      <div className="flex items-center gap-1">
                        {day.habitMarks.map((m) => (
                          <span
                            key={m.habitId}
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor: m.done
                                ? getHabitHex(m.color)
                                : 'transparent',
                              border: m.done
                                ? 'none'
                                : '1px solid currentColor',
                              opacity: m.done ? 1 : 0.35,
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {dayGoalsForDate.length > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700/70 text-slate-700 dark:text-slate-300 tabular-nums">
                        {t('homeGoalsBlockTitle')}:{' '}
                        {formatDigits(
                          `${doneDayGoals}/${dayGoalsForDate.length}`,
                          settings.language,
                          settings.numberStyle
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right side score pill */}
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={`text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-xl ${
                      day.state === 'good'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : day.state === 'mixed'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : day.state === 'bad' && !day.isFuture
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : 'bg-slate-200/70 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {day.scheduledCount > 0
                      ? formatDigits(
                          `${day.completedCount}/${day.scheduledCount}`,
                          settings.language,
                          settings.numberStyle
                        )
                      : '—'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </DesignCard>
    </div>
  );
};
