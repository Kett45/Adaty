import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Flame,
  Plus,
  Target,
  X,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  buildMonthCalendarGrid,
  CalendarCellData,
} from '../../core/calendarUtils';
import {
  formatDigits,
  formatHHMMDisplay,
  getOrderedWeekdays,
} from '../../core/dateUtils';
import {
  calculateGoalProgress,
  formatPeriodKeyLabel,
  shiftMonthKey,
  shiftWeekKey,
} from '../../core/goalNoteUtils';
import {
  calculateDayScore,
  calculateHabitStreak,
  isHabitEntryCompleted,
  isHabitScheduledForDate,
} from '../../core/habitUtils';
import { DayEntry, Goal, Habit } from '../../data/models';
import { HabitIconBadge } from '../habits/HabitIconBadge';
import {
  recordWidgetCheckForAppAnimation,
  WidgetInstance,
} from './widgetStorage';

interface BaseWidgetCardProps {
  instance: WidgetInstance;
  todayISO: string;
  onUpdateInstance: (partial: Partial<WidgetInstance>) => void;
}

function getWidgetCellClasses(cell: CalendarCellData): string {
  if (!cell.inCurrentMonth) {
    return 'opacity-30 text-slate-400 dark:text-slate-600 bg-transparent';
  }
  if (cell.state === 'good') {
    return 'bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 border border-emerald-500/40 font-extrabold';
  }
  if (cell.state === 'mixed') {
    return 'bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-500/40 font-extrabold';
  }
  if (cell.state === 'bad') {
    return 'bg-rose-500/15 text-rose-800 dark:text-rose-200 border border-rose-500/35 font-bold';
  }
  if (cell.isFriday) {
    return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 font-bold';
  }
  return 'bg-slate-100/80 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 font-semibold';
}

function getFirstISOOfWeekKey(weekKey: string, todayISO: string): string {
  const match = (weekKey || '').match(/^(\d{4})-W(\d{1,2})$/);
  if (!match) return todayISO;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const dt = new Date(year, 0, 1 + (week - 1) * 7, 12, 0, 0);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 1. MONTH CALENDAR WIDGET (Google Calendar style)
 * - Week numbers on start side (tap -> opens WeekScreen)
 * - Today highlighted, Fridays accented, cells colored by state
 * - Previous / Next month arrows + "+" button
 * - Tap a day -> opens DayScreen
 */
export const MonthCalendarWidgetCard: React.FC<
  BaseWidgetCardProps & { embeddedInCombined?: boolean }
> = ({ instance, todayISO, onUpdateInstance, embeddedInCombined = false }) => {
  const {
    settings,
    habits,
    dayEntries,
    setSelectedDate,
    navigate,
    openDayScreen,
    openWeekScreen,
    openHabitEditor,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const orderedWeekdays = useMemo(
    () => getOrderedWeekdays(settings.firstDayOfWeek, settings.language),
    [settings.firstDayOfWeek, settings.language]
  );

  const weekRows = useMemo(
    () =>
      buildMonthCalendarGrid(
        instance.monthKey,
        settings.firstDayOfWeek,
        habits,
        dayEntries
      ),
    [instance.monthKey, settings.firstDayOfWeek, habits, dayEntries]
  );

  const monthTitle = useMemo(
    () =>
      formatPeriodKeyLabel(
        'month',
        instance.monthKey,
        settings.language,
        settings.numberStyle
      ),
    [instance.monthKey, settings.language, settings.numberStyle]
  );

  const monthStats = useMemo(() => {
    let totalDays = 0;
    let goodDays = 0;
    let sumPercent = 0;
    for (const row of weekRows) {
      for (const cell of row.cells) {
        if (cell.inCurrentMonth && cell.scheduledCount > 0 && !cell.isFuture) {
          totalDays++;
          sumPercent += cell.percent;
          if (cell.state === 'good') goodDays++;
        }
      }
    }
    const avgPercent =
      totalDays > 0 ? Math.round(sumPercent / totalDays) : 0;
    return { totalDays, goodDays, avgPercent };
  }, [weekRows]);

  const handleOpenMonth = () => {
    setSelectedDate(`${instance.monthKey}-01`);
    navigate('month');
  };

  return (
    <div
      className={
        embeddedInCombined
          ? 'space-y-2'
          : 'rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 shadow-sm space-y-2.5'
      }
    >
      {/* Widget Top Header: Month Title (Tap -> Month) + Prev/Next Arrows + Plus Button */}
      <div className="flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={handleOpenMonth}
          className="min-h-[38px] px-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 text-start transition"
        >
          <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
            {monthTitle}
          </span>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdateInstance({
                monthKey: shiftMonthKey(instance.monthKey, -1),
              })
            }
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
            aria-label="Previous month"
          >
            {isAr ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateInstance({
                monthKey: shiftMonthKey(instance.monthKey, 1),
              })
            }
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
            aria-label="Next month"
          >
            {isAr ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => openHabitEditor(null, null)}
            className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold active:scale-95 transition shadow-xs"
            title={isAr ? 'إضافة عادة' : 'Gewohnheit hinzufügen'}
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Weekday Header Row (Week number column on start side + 7 days) */}
      <div className="grid grid-cols-8 gap-1 items-center text-center">
        <div className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500">
          {isAr ? 'أسب' : 'KW'}
        </div>
        {orderedWeekdays.map((wd) => (
          <div
            key={wd.index}
            className={`text-[10px] font-extrabold truncate py-0.5 rounded-md ${
              wd.isFriday
                ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {wd.short}
          </div>
        ))}
      </div>

      {/* Month Weeks Grid */}
      <div className="space-y-1">
        {weekRows.map((row) => {
          const weekNumText = formatDigits(
            row.weekNumber,
            settings.language,
            settings.numberStyle
          );
          const repCell =
            row.cells.find((c) => c.inCurrentMonth) || row.cells[0];

          return (
            <div
              key={`${row.weekKey}_${row.startDateISO}`}
              className="grid grid-cols-8 gap-1 items-center"
            >
              {/* Left/Start Week Number Button -> Opens that Week */}
              <button
                type="button"
                onClick={() => openWeekScreen(repCell.iso)}
                className="min-h-[32px] rounded-lg bg-slate-100/90 dark:bg-slate-800/90 hover:bg-amber-500/20 text-[10px] font-extrabold text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-300 flex items-center justify-center transition"
                title={
                  isAr
                    ? `فتح الأسبوع ${weekNumText}`
                    : `Woche ${weekNumText} öffnen`
                }
              >
                {isAr ? `أ${weekNumText}` : `W${weekNumText}`}
              </button>

              {/* 7 Day Cells -> Tap opens that Day */}
              {row.cells.map((cell) => {
                const dayNumStr = formatDigits(
                  cell.dayNumber,
                  settings.language,
                  settings.numberStyle
                );
                const isToday = cell.iso === todayISO;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => openDayScreen(cell.iso)}
                    className={`min-h-[32px] rounded-lg flex flex-col items-center justify-center py-0.5 transition relative ${getWidgetCellClasses(
                      cell
                    )} ${
                      isToday
                        ? 'ring-2 ring-slate-900 dark:ring-amber-400 shadow-xs'
                        : ''
                    }`}
                  >
                    <span className="text-[11px] leading-tight tabular-nums">
                      {dayNumStr}
                    </span>

                    {/* In large size, show tiny habit mark dots inside each day cell */}
                    {instance.size === 'large' &&
                      cell.inCurrentMonth &&
                      cell.habitMarks.length > 0 && (
                        <div className="flex items-center justify-center gap-0.5 mt-0.5">
                          {cell.habitMarks.slice(0, 3).map((m) => (
                            <span
                              key={m.habitId}
                              className={`w-1 h-1 rounded-full ${
                                m.done
                                  ? 'bg-emerald-600 dark:bg-emerald-400'
                                  : 'bg-slate-300 dark:bg-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Footer legend / summary (shown in medium & large sizes) */}
      {instance.size !== 'compact' && !embeddedInCombined && (
        <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-[10px] font-bold text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {isAr ? 'ممتاز' : 'Gut'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              {isAr ? 'متوسط / جمعة' : 'Teilw. / Fr'}
            </span>
          </div>
          <span>
            {isAr
              ? `أيام ممتازة: ${formatDigits(
                  monthStats.goodDays,
                  settings.language,
                  settings.numberStyle
                )} · ${formatDigits(
                  monthStats.avgPercent,
                  settings.language,
                  settings.numberStyle
                )}٪`
              : `Gute Tage: ${formatDigits(
                  monthStats.goodDays,
                  settings.language,
                  settings.numberStyle
                )} · ${formatDigits(
                  monthStats.avgPercent,
                  settings.language,
                  settings.numberStyle
                )}%`}
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * 2. TODAY'S HABITS WIDGET
 * - Habits grouped by slot
 * - Tap a check habit: turns black with a check and saves immediately without leaving the widget; tap again to undo
 * - Number habits: tap opens a compact chooser right over the widget, saves, and returns
 * - Static streak flame image/badge (0% battery drain)
 */
export const TodayHabitsWidgetCard: React.FC<BaseWidgetCardProps> = ({
  instance,
  todayISO,
}) => {
  const {
    settings,
    slots,
    habits,
    dayEntries,
    navigate,
    openHabitEditor,
    toggleCheckHabit,
    setNumberHabitValue,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const [chooserHabit, setChooserHabit] = useState<Habit | null>(null);
  const [customNumInput, setCustomNumInput] = useState<string>('');

  const entriesForToday = useMemo(() => {
    const map: Record<string, DayEntry> = {};
    for (const e of dayEntries) {
      if (e.date === todayISO) {
        map[e.habitId] = e;
      }
    }
    return map;
  }, [dayEntries, todayISO]);

  const scheduledHabits = useMemo(
    () =>
      habits
        .filter((h) =>
          isHabitScheduledForDate(h, todayISO, entriesForToday[h.id])
        )
        .sort((a, b) => a.order - b.order),
    [habits, todayISO, entriesForToday]
  );

  const dayScore = useMemo(
    () => calculateDayScore(habits, entriesForToday, todayISO),
    [habits, entriesForToday, todayISO]
  );

  const bestStreak = useMemo(() => {
    let best = 0;
    for (const h of scheduledHabits) {
      const s = calculateHabitStreak(h, dayEntries, todayISO);
      if (s > best) best = s;
    }
    return best;
  }, [scheduledHabits, dayEntries, todayISO]);

  const orderedSlots = useMemo(
    () => [...slots].sort((a, b) => a.order - b.order),
    [slots]
  );

  const handleTapHabit = async (habit: Habit) => {
    if (habit.type === 'number') {
      const currentVal = entriesForToday[habit.id]?.numberValue;
      setCustomNumInput(currentVal !== undefined ? String(currentVal) : '');
      setChooserHabit(habit);
      return;
    }
    await toggleCheckHabit(todayISO, habit.id);
    recordWidgetCheckForAppAnimation(habit.name);
  };

  const handlePickNumber = async (habit: Habit, val: number | undefined) => {
    await setNumberHabitValue(todayISO, habit.id, val);
    recordWidgetCheckForAppAnimation(habit.name);
    setChooserHabit(null);
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 shadow-sm space-y-2.5 relative overflow-hidden">
      {/* Header: Title (Tap -> Home) + Static Streak Flame Image + Day Score + Add Button */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="min-h-[38px] px-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-start transition min-w-0"
        >
          {/* Static Streak Flame & Character Image (Static Image Only - Zero Continuous CPU Animation) */}
          <div className="w-9 h-9 rounded-xl bg-slate-900 border border-amber-500/40 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src={
                bestStreak >= 30
                  ? '/assets/streak/flame_legendary.jpg'
                  : bestStreak >= 3
                  ? '/assets/streak/flame_hero.jpg'
                  : '/assets/streak/flame_ember.jpg'
              }
              alt="Streak Flame"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {isAr ? 'عادات اليوم' : 'Heute'}
              </span>
              <span className="text-[11px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">
                🔥{' '}
                {formatDigits(
                  bestStreak,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            </div>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
              {formatDigits(
                dayScore.completedCount,
                settings.language,
                settings.numberStyle
              )}
              /
              {formatDigits(
                dayScore.scheduledCount,
                settings.language,
                settings.numberStyle
              )}{' '}
              ({formatDigits(
                dayScore.percent,
                settings.language,
                settings.numberStyle
              )}
              {isAr ? '٪' : '%'})
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openHabitEditor(null, null)}
          className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold shrink-0 active:scale-95 transition"
          title={isAr ? 'إضافة عادة' : 'Neue Gewohnheit'}
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
        </button>
      </div>

      {/* Thin instant progress bar */}
      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-slate-900 dark:bg-amber-500 rounded-full"
          style={{ width: `${dayScore.percent}%` }}
        />
      </div>

      {/* Habits Grouped by Slot */}
      {scheduledHabits.length === 0 ? (
        <div className="py-5 text-center space-y-2">
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {t('widgetEmptyHabitsToday')}
          </p>
          <button
            type="button"
            onClick={() => openHabitEditor(null, null)}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'إضافة أول عادة' : 'Gewohnheit anlegen'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {orderedSlots.map((slot) => {
            const slotHabits = scheduledHabits.filter(
              (h) => h.slotId === slot.id
            );
            if (slotHabits.length === 0) return null;

            const displayHabits =
              instance.size === 'compact'
                ? slotHabits.slice(0, 2)
                : slotHabits;

            return (
              <div key={slot.id} className="space-y-1">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                    {isAr ? slot.nameAr : slot.nameDe}
                  </span>
                  {instance.size === 'large' && (
                    <span className="text-[10px] font-bold text-slate-400">
                      {formatHHMMDisplay(
                        slot.time,
                        settings.language,
                        settings.timeFormat,
                        settings.numberStyle
                      )}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  {displayHabits.map((habit) => {
                    const entry = entriesForToday[habit.id];
                    const isDone = isHabitEntryCompleted(habit, entry);
                    const streak = calculateHabitStreak(
                      habit,
                      dayEntries,
                      todayISO
                    );
                    const numVal = entry?.numberValue;

                    return (
                      <button
                        key={habit.id}
                        type="button"
                        onClick={() => handleTapHabit(habit)}
                        className={`w-full min-h-[44px] px-2.5 py-1.5 rounded-2xl border flex items-center justify-between gap-2 text-start transition ${
                          isDone
                            ? 'bg-slate-950 dark:bg-slate-950 border-slate-950 dark:border-amber-500/60 text-white'
                            : 'bg-slate-50/90 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <HabitIconBadge
                            icon={habit.icon}
                            color={habit.color}
                            size="sm"
                          />
                          <span
                            dir="auto"
                            className={`text-xs font-extrabold truncate ${
                              isDone ? 'text-white' : ''
                            }`}
                          >
                            {habit.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Static streak indicator if >= 3 days */}
                          {streak >= 3 && (
                            <span
                              className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md ${
                                isDone
                                  ? 'bg-white/15 text-amber-300'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              🔥{' '}
                              {formatDigits(
                                streak,
                                settings.language,
                                settings.numberStyle
                              )}
                            </span>
                          )}

                          {/* Check box or Number pill */}
                          {habit.type === 'number' ? (
                            <span
                              className={`min-w-[44px] min-h-[30px] px-2 rounded-xl text-xs font-extrabold flex items-center justify-center tabular-nums ${
                                isDone
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {numVal !== undefined
                                ? formatDigits(
                                    numVal,
                                    settings.language,
                                    settings.numberStyle
                                  )
                                : '٠'}
                              {habit.targetValue
                                ? `/${formatDigits(
                                    habit.targetValue,
                                    settings.language,
                                    settings.numberStyle
                                  )}`
                                : ''}
                            </span>
                          ) : (
                            <span
                              className={`w-7 h-7 rounded-xl border-2 flex items-center justify-center ${
                                isDone
                                  ? 'bg-white text-slate-950 border-white'
                                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                              }`}
                            >
                              {isDone && (
                                <Check className="w-4 h-4 stroke-[3]" />
                              )}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Over-Widget Compact Number Chooser Overlay (Saves immediately and returns to widget) */}
      {chooserHabit && (
        <div className="inset-0 absolute z-20 bg-slate-950/85 backdrop-blur-xs p-3.5 flex flex-col justify-center rounded-3xl text-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold truncate">
              {chooserHabit.name}
            </span>
            <button
              type="button"
              onClick={() => setChooserHabit(null)}
              className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Preset Numbers Row */}
          <div className="grid grid-cols-3 gap-1.5">
            {(chooserHabit.numberPresets?.length
              ? chooserHabit.numberPresets
              : [1, 2, 3, 5, 8, 10]
            )
              .slice(0, 6)
              .map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePickNumber(chooserHabit, preset)}
                  className="min-h-[38px] rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold active:scale-95 transition"
                >
                  {formatDigits(
                    preset,
                    settings.language,
                    settings.numberStyle
                  )}
                </button>
              ))}
          </div>

          {/* Custom Value & Clear Row */}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              value={customNumInput}
              onChange={(e) => setCustomNumInput(e.target.value)}
              placeholder={isAr ? 'رقم آخر...' : 'Wert...'}
              className="flex-1 min-h-[38px] px-2.5 rounded-xl bg-white/10 border border-white/20 text-xs font-bold text-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = Number(customNumInput);
                if (!Number.isNaN(parsed) && parsed >= 0) {
                  handlePickNumber(chooserHabit, parsed);
                }
              }}
              className="min-h-[38px] px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
            >
              {t('saveBtn')}
            </button>
            <button
              type="button"
              onClick={() => handlePickNumber(chooserHabit, undefined)}
              className="min-h-[38px] px-2.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold"
            >
              {isAr ? 'مسح' : '0'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Shared checklist renderer for 3. MONTH GOALS WIDGET, 4. WEEK GOALS WIDGET,
 * and the bottom half of 5. COMBINED MONTH + GOALS WIDGET.
 */
export const GoalsChecklistWidgetSection: React.FC<{
  scope: 'month' | 'week';
  periodKey: string;
  size: WidgetInstance['size'];
  todayISO: string;
  onShiftPeriod: (delta: number) => void;
  embeddedInCombined?: boolean;
}> = ({
  scope,
  periodKey,
  size,
  todayISO,
  onShiftPeriod,
  embeddedInCombined = false,
}) => {
  const {
    settings,
    goals,
    goalSteps,
    setSelectedDate,
    navigate,
    openWeekScreen,
    openGoalEditor,
    quickAddGoal,
    toggleGoalDone,
    toggleGoalStepDone,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const [quickText, setQuickText] = useState<string>('');

  const periodGoals = useMemo(
    () =>
      goals
        .filter(
          (g) =>
            g.scope === scope && g.periodKey === periodKey && !g.archived
        )
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return a.order - b.order;
        }),
    [goals, scope, periodKey]
  );

  const periodTitle = useMemo(
    () =>
      formatPeriodKeyLabel(
        scope,
        periodKey,
        settings.language,
        settings.numberStyle
      ),
    [scope, periodKey, settings.language, settings.numberStyle]
  );

  const overallProgress = useMemo(() => {
    if (periodGoals.length === 0) return { doneCount: 0, total: 0, percent: 0 };
    let sumFraction = 0;
    let doneCount = 0;
    for (const g of periodGoals) {
      const prog = calculateGoalProgress(g, goalSteps, goals);
      sumFraction += prog.fraction;
      if (g.done) doneCount++;
    }
    const percent = Math.round((sumFraction / periodGoals.length) * 100);
    return { doneCount, total: periodGoals.length, percent };
  }, [periodGoals, goalSteps, goals]);

  const handleTapHeaderTitle = () => {
    if (scope === 'month') {
      setSelectedDate(`${periodKey}-01`);
      navigate('month');
    } else {
      const iso = getFirstISOOfWeekKey(periodKey, todayISO);
      openWeekScreen(iso);
    }
  };

  const handleToggleGoal = async (goal: Goal) => {
    await toggleGoalDone(goal.id);
    recordWidgetCheckForAppAnimation(goal.text);
  };

  const handleToggleStep = async (stepId: string, stepText: string) => {
    await toggleGoalStepDone(stepId);
    recordWidgetCheckForAppAnimation(stepText);
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    await quickAddGoal(quickText.trim(), scope, periodKey);
    setQuickText('');
  };

  const displayedGoals =
    size === 'compact' ? periodGoals.slice(0, 3) : periodGoals;

  return (
    <div
      className={
        embeddedInCombined
          ? 'space-y-2 pt-2.5 border-t border-slate-200/80 dark:border-slate-800'
          : 'rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-3.5 shadow-sm space-y-2.5'
      }
    >
      {/* Header: Period Title (Tap -> Month or Week) + Arrows (unless embedded) + "+" button */}
      <div className="flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={handleTapHeaderTitle}
          className="min-h-[38px] px-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 text-start transition min-w-0"
        >
          <Target className="w-4 h-4 text-amber-500 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
              {scope === 'month'
                ? isAr
                  ? `أهداف ${periodTitle}`
                  : `Monatsziele · ${periodTitle}`
                : isAr
                ? `أهداف ${periodTitle}`
                : `Wochenziele · ${periodTitle}`}
            </p>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
              {formatDigits(
                overallProgress.doneCount,
                settings.language,
                settings.numberStyle
              )}
              /
              {formatDigits(
                overallProgress.total,
                settings.language,
                settings.numberStyle
              )}{' '}
              ({formatDigits(
                overallProgress.percent,
                settings.language,
                settings.numberStyle
              )}
              {isAr ? '٪' : '%'})
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {!embeddedInCombined && (
            <>
              <button
                type="button"
                onClick={() => onShiftPeriod(-1)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
                aria-label="Previous period"
              >
                {isAr ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onShiftPeriod(1)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
                aria-label="Next period"
              >
                {isAr ? (
                  <ChevronLeft className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => openGoalEditor(null, scope, periodKey)}
            className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold active:scale-95 transition"
            title={isAr ? 'هدف جديد' : 'Neues Ziel'}
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Thin Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-emerald-500 rounded-full"
          style={{ width: `${overallProgress.percent}%` }}
        />
      </div>

      {/* Checklist Rows */}
      {displayedGoals.length === 0 ? (
        <div className="py-3 text-center">
          <p className="text-xs font-bold text-slate-400 dark:text-slate-500">
            {scope === 'month'
              ? t('widgetEmptyMonthGoals')
              : t('widgetEmptyWeekGoals')}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {displayedGoals.map((goal) => {
            const prog = calculateGoalProgress(goal, goalSteps, goals);
            const stepsForGoal = goalSteps
              .filter((s) => s.goalId === goal.id)
              .sort((a, b) => a.order - b.order);

            return (
              <div
                key={goal.id}
                className="rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 px-2.5 py-2 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  {/* Checkbox + Goal Text */}
                  <button
                    type="button"
                    onClick={() => handleToggleGoal(goal)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-start"
                  >
                    <span
                      className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 ${
                        goal.done
                          ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {goal.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                    <span
                      dir="auto"
                      className={`text-xs font-bold truncate ${
                        goal.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {goal.text}
                    </span>
                  </button>

                  {/* Step counter badge (e.g. 3/5) + edit tap */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {prog.totalSteps > 0 && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 tabular-nums">
                        {formatDigits(
                          prog.doneSteps,
                          settings.language,
                          settings.numberStyle
                        )}
                        /
                        {formatDigits(
                          prog.totalSteps,
                          settings.language,
                          settings.numberStyle
                        )}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openGoalEditor(goal.id)}
                      className="text-[10px] font-extrabold text-slate-400 hover:text-amber-500 px-1"
                    >
                      •••
                    </button>
                  </div>
                </div>

                {/* In Large size, show individual steps under the goal */}
                {size === 'large' && stepsForGoal.length > 0 && (
                  <div className="ps-6 space-y-1 pt-0.5 border-t border-slate-200/50 dark:border-slate-700/50">
                    {stepsForGoal.slice(0, 5).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleToggleStep(st.id, st.text)}
                        className={`w-full flex items-center gap-1.5 text-start text-[11px] py-0.5 ${
                          st.indent === 1 ? 'ps-3' : ''
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center shrink-0 ${
                            st.done
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                              : 'border-slate-400'
                          }`}
                        >
                          {st.done && (
                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                          )}
                        </span>
                        <span
                          dir="auto"
                          className={`truncate ${
                            st.done
                              ? 'line-through text-slate-400'
                              : 'text-slate-700 dark:text-slate-300 font-semibold'
                          }`}
                        >
                          {st.text}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Inline Quick Add Goal Form (Medium & Large sizes) */}
      {size !== 'compact' && (
        <form onSubmit={handleQuickAdd} className="flex items-center gap-1.5">
          <input
            type="text"
            dir="auto"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder={t('widgetQuickAddGoalPlaceholder')}
            className="flex-1 min-h-[36px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-xs font-semibold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          {quickText.trim() && (
            <button
              type="submit"
              className="min-h-[36px] px-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-extrabold flex items-center gap-1"
            >
              <CornerDownLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      )}
    </div>
  );
};

/**
 * 3. MONTH GOALS WIDGET
 */
export const MonthGoalsWidgetCard: React.FC<BaseWidgetCardProps> = ({
  instance,
  todayISO,
  onUpdateInstance,
}) => (
  <GoalsChecklistWidgetSection
    scope="month"
    periodKey={instance.monthKey}
    size={instance.size}
    todayISO={todayISO}
    onShiftPeriod={(delta) =>
      onUpdateInstance({ monthKey: shiftMonthKey(instance.monthKey, delta) })
    }
  />
);

/**
 * 4. WEEK GOALS WIDGET
 */
export const WeekGoalsWidgetCard: React.FC<BaseWidgetCardProps> = ({
  instance,
  todayISO,
  onUpdateInstance,
}) => (
  <GoalsChecklistWidgetSection
    scope="week"
    periodKey={instance.weekKey}
    size={instance.size}
    todayISO={todayISO}
    onShiftPeriod={(delta) =>
      onUpdateInstance({ weekKey: shiftWeekKey(instance.weekKey, delta) })
    }
  />
);

/**
 * 5. COMBINED 5TH LARGE WIDGET (Month Calendar Grid + Month Goals Underneath)
 */
export const CombinedMonthGoalsWidgetCard: React.FC<BaseWidgetCardProps> = ({
  instance,
  todayISO,
  onUpdateInstance,
}) => {
  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-500/40 dark:border-amber-500/35 p-3.5 shadow-md space-y-3">
      <MonthCalendarWidgetCard
        instance={instance}
        todayISO={todayISO}
        onUpdateInstance={onUpdateInstance}
        embeddedInCombined
      />
      <GoalsChecklistWidgetSection
        scope="month"
        periodKey={instance.monthKey}
        size={instance.size}
        todayISO={todayISO}
        onShiftPeriod={(delta) =>
          onUpdateInstance({
            monthKey: shiftMonthKey(instance.monthKey, delta),
          })
        }
        embeddedInCombined
      />
    </div>
  );
};
