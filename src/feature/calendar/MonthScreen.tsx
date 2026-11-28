import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CornerDownLeft,
  Flame,
  ListFilter,
  Plus,
  Snowflake,
  X,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { DesignCard, SectionHeader } from '../../core/DesignSystem';
import {
  buildMonthCalendarGrid,
  CalendarCellData,
} from '../../core/calendarUtils';
import {
  formatDigits,
  formatTodayHeaderDate,
  getOrderedWeekdays,
  parseISODate,
  toISODate,
} from '../../core/dateUtils';
import {
  formatPeriodKeyLabel,
  getMonthKeyFromISO,
  shiftMonthKey,
} from '../../core/goalNoteUtils';
import { HABIT_COLORS } from '../../core/habitUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { MotionTier } from '../../data/models';
import { CompactGoalRow } from '../goals/KeepChecklistComponents';
import {
  calculateMonthlyFreezeSummary,
  computeHabitStreakDetail,
  FreezeWalletState,
  HabitStreakDetail,
  loadFreezeWallet,
  saveFreezeWallet,
} from '../streak/streakSystem';
import {
  AnimatedMascotAvatar,
  FLAME_LEVEL_META,
  StreakStudioModal,
} from '../streak/FlameMascotComponents';

export const MonthScreen: React.FC = () => {
  const {
    settings,
    habits,
    dayEntries,
    goals,
    selectedDate,
    setSelectedDate,
    openDayScreen,
    openWeekScreen,
    openGoalEditor,
    quickAddGoal,
    toggleGoalDone,
    deleteGoalWithUndo,
    updateSettings,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);
  const todayISO = toISODate(new Date());

  const [monthKey, setMonthKey] = useState<string>(() =>
    getMonthKeyFromISO(selectedDate)
  );
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [goalsExpanded, setGoalsExpanded] = useState<boolean>(true);
  const [quickGoalText, setQuickGoalText] = useState<string>('');
  const [showMonthDaysModal, setShowMonthDaysModal] = useState<boolean>(false);
  const [showStreakStudio, setShowStreakStudio] = useState<boolean>(false);
  const [freezeWallet, setFreezeWallet] = useState<FreezeWalletState>(() =>
    loadFreezeWallet(monthKey)
  );

  const freezeSummary = useMemo(
    () =>
      calculateMonthlyFreezeSummary(
        monthKey,
        habits,
        dayEntries,
        freezeWallet,
        todayISO
      ),
    [monthKey, habits, dayEntries, freezeWallet, todayISO]
  );

  const streakDetailsByHabit = useMemo(() => {
    const map: Record<string, HabitStreakDetail> = {};
    let autoPool = freezeSummary.remainingCount;
    for (const h of habits) {
      const det = computeHabitStreakDetail(
        h,
        dayEntries,
        selectedDate,
        freezeWallet,
        autoPool
      );
      map[h.id] = det;
      if (det.isFrozen && autoPool > 0) {
        autoPool = Math.max(0, autoPool - 1);
      }
    }
    return map;
  }, [habits, dayEntries, selectedDate, freezeWallet, freezeSummary.remainingCount]);

  const bestStreakDetail = useMemo(() => {
    return Object.values(streakDetailsByHabit).reduce<
      HabitStreakDetail | undefined
    >(
      (best, cur) => (!best || cur.streak > best.streak ? cur : best),
      undefined
    );
  }, [streakDetailsByHabit]);

  const anyFrozen = useMemo(
    () => Object.values(streakDetailsByHabit).some((d) => d.isFrozen),
    [streakDetailsByHabit]
  );

  const handleActivateManualFreeze = (habitId: string, dateISO: string) => {
    if (freezeSummary.remainingCount <= 0) return;
    const existing = freezeWallet.manualFrozenDatesByHabit[habitId] || [];
    if (existing.includes(dateISO)) return;

    const nextWallet: FreezeWalletState = {
      ...freezeWallet,
      manualFrozenDatesByHabit: {
        ...freezeWallet.manualFrozenDatesByHabit,
        [habitId]: [...existing, dateISO],
      },
    };
    setFreezeWallet(nextWallet);
    saveFreezeWallet(nextWallet);
    showToast(
      isAr
        ? '🧊 تم تفعيل درع التجميد لحماية سلسلة العادة!'
        : '🧊 Frost-Schutzschild für diese Gewohnheit aktiviert!'
    );
  };

  const handleChangeMotionTier = async (tier: MotionTier) => {
    await updateSettings({ motionTier: tier });
  };

  const orderedWeekdays = useMemo(
    () => getOrderedWeekdays(settings.firstDayOfWeek, settings.language),
    [settings.firstDayOfWeek, settings.language]
  );

  const weekRows = useMemo(
    () =>
      buildMonthCalendarGrid(
        monthKey,
        settings.firstDayOfWeek,
        habits,
        dayEntries
      ),
    [monthKey, settings.firstDayOfWeek, habits, dayEntries]
  );

  const monthGoals = useMemo(
    () =>
      goals
        .filter(
          (g) =>
            g.scope === 'month' && g.periodKey === monthKey && !g.archived
        )
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return a.order - b.order;
        }),
    [goals, monthKey]
  );

  const doneMonthGoals = monthGoals.filter((g) => g.done).length;
  const monthGoalsPercent =
    monthGoals.length > 0
      ? Math.round((doneMonthGoals / monthGoals.length) * 100)
      : 0;

  const allCurrentMonthDays = useMemo(() => {
    const list: CalendarCellData[] = [];
    for (const row of weekRows) {
      for (const cell of row.cells) {
        if (cell.inCurrentMonth) {
          list.push(cell);
        }
      }
    }
    return list;
  }, [weekRows]);

  const goodDaysCount = allCurrentMonthDays.filter(
    (c) => c.state === 'good'
  ).length;
  const mixedDaysCount = allCurrentMonthDays.filter(
    (c) => c.state === 'mixed'
  ).length;
  const badDaysCount = allCurrentMonthDays.filter(
    (c) => c.state === 'bad' && !c.isFuture
  ).length;

  const handleChangeMonth = (delta: number) => {
    setSlideDir(delta > 0 ? 1 : -1);
    const nextKey = shiftMonthKey(monthKey, delta);
    setMonthKey(nextKey);
  };

  const handleJumpToday = () => {
    const currentMonthKey = getMonthKeyFromISO(todayISO);
    if (currentMonthKey !== monthKey) {
      setSlideDir(currentMonthKey > monthKey ? 1 : -1);
      setMonthKey(currentMonthKey);
    }
    setSelectedDate(todayISO);
  };

  const handleQuickAddMonthGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickGoalText.trim()) return;
    await quickAddGoal(quickGoalText, 'month', monthKey);
    setQuickGoalText('');
  };

  const getHabitHex = (colorId: string) => {
    return HABIT_COLORS.find((c) => c.id === colorId)?.hex || '#f59e0b';
  };

  const getCellStateStyle = (cell: CalendarCellData) => {
    if (!cell.inCurrentMonth) {
      return 'opacity-40 bg-slate-50/40 dark:bg-slate-900/30 border-slate-200/40 dark:border-slate-800/40 text-slate-400';
    }
    if (cell.state === 'good') {
      return 'bg-emerald-500/15 dark:bg-emerald-500/20 border-emerald-500/40 text-emerald-900 dark:text-emerald-200';
    }
    if (cell.state === 'mixed') {
      return 'bg-amber-500/15 dark:bg-amber-500/20 border-amber-500/40 text-amber-900 dark:text-amber-200';
    }
    if (cell.state === 'bad' && !cell.isFuture) {
      return 'bg-rose-500/12 dark:bg-rose-500/15 border-rose-500/35 text-rose-900 dark:text-rose-200';
    }
    if (cell.isFriday) {
      return 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300';
    }
    return 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-800 text-slate-800 dark:text-slate-200';
  };

  const slideOffset =
    motionCfg.tier === 'off' ? 0 : (isAr ? -1 : 1) * slideDir * 24;

  return (
    <div className="space-y-3.5">
      {/* Month Top Navigation & Summary Card */}
      <DesignCard className="p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleChangeMonth(-1)}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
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
              onClick={() => handleChangeMonth(1)}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
              aria-label="Next month"
            >
              {isAr ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowMonthDaysModal(true)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 transition flex items-center gap-1.5"
          >
            <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {formatPeriodKeyLabel(
                'month',
                monthKey,
                settings.language,
                settings.numberStyle
              )}
            </span>
            <ListFilter className="w-3.5 h-3.5 text-amber-500" />
          </button>

          <button
            type="button"
            onClick={handleJumpToday}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-extrabold active:scale-95 transition"
          >
            {t('todayBtn')}
          </button>
        </div>

        {/* Status Legend & Counts */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold pt-0.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>{t('monthStateGood')}:</span>
              <span className="tabular-nums">
                {formatDigits(
                  goodDaysCount,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>{t('monthStateMixed')}:</span>
              <span className="tabular-nums">
                {formatDigits(
                  mixedDaysCount,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>{t('monthStateBad')}:</span>
              <span className="tabular-nums">
                {formatDigits(
                  badDaysCount,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowMonthDaysModal(true)}
            className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 underline shrink-0"
          >
            {t('monthPickerBtn')}
          </button>
        </div>

        {/* Phase 9: Month Streak Flame, Mascot & Freeze Shields Bar */}
        <button
          type="button"
          onClick={() => setShowStreakStudio(true)}
          className="w-full px-2.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-start active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AnimatedMascotAvatar
              level={bestStreakDetail?.level || 'spark'}
              mood={
                anyFrozen
                  ? 'frozen'
                  : (bestStreakDetail?.streak || 0) >= 7
                  ? 'proud'
                  : 'happy'
              }
              isFrozen={anyFrozen}
              motionTier={settings.motionTier}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {isAr
                  ? `شعلة الشهر: ${
                      FLAME_LEVEL_META[bestStreakDetail?.level || 'none'].nameAr
                    }`
                  : `Monats-Flamme: ${
                      FLAME_LEVEL_META[bestStreakDetail?.level || 'none'].nameDe
                    }`}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {isAr
                  ? `أطول سلسلة نشطة: ${formatDigits(
                      bestStreakDetail?.streak || 0,
                      settings.language,
                      settings.numberStyle
                    )} يوم · اضغط لعرض شعلول ودروع التجميد`
                  : `Aktive Serie: ${formatDigits(
                      bestStreakDetail?.streak || 0,
                      settings.language,
                      settings.numberStyle
                    )} Tage · Tippen für Maskottchen & Frost`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-extrabold tabular-nums">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {formatDigits(
                bestStreakDetail?.streak || 0,
                settings.language,
                settings.numberStyle
              )}
            </span>
            <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 text-xs font-extrabold tabular-nums">
              <Snowflake className="w-3.5 h-3.5 text-sky-500" />
              {formatDigits(
                freezeSummary.remainingCount,
                settings.language,
                settings.numberStyle
              )}
            </span>
          </div>
        </button>
      </DesignCard>

      {/* Google-Calendar-style Month Grid with Week Number column */}
      <DesignCard className="p-2.5 space-y-1.5 overflow-hidden">
        {/* Weekday Header Row (8 columns: 1 Week # + 7 Days) */}
        <div className="grid grid-cols-8 gap-1 text-center pb-1 border-b border-slate-200/70 dark:border-slate-800">
          <div className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 flex items-center justify-center">
            {t('monthWeekNumberCol')}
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

        {/* Animated Month Grid Rows */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={monthKey}
            initial={{ opacity: 0, x: slideOffset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -slideOffset }}
            transition={{
              duration: motionCfg.tier === 'off' ? 0.01 : 0.2,
              ease: 'easeOut',
            }}
            className="space-y-1"
          >
            {weekRows.map((row) => {
              const firstInMonth =
                row.cells.find((c) => c.inCurrentMonth) || row.cells[0];
              return (
                <div
                  key={`${monthKey}_${row.weekKey}_${row.startDateISO}`}
                  className="grid grid-cols-8 gap-1 items-stretch"
                >
                  {/* Week Number Button -> Opens WeekScreen */}
                  <button
                    type="button"
                    onClick={() => openWeekScreen(firstInMonth.iso)}
                    className="min-h-[54px] rounded-xl bg-slate-100/90 dark:bg-slate-800/80 hover:bg-amber-500/20 border border-slate-200/80 dark:border-slate-700/70 flex flex-col items-center justify-center text-amber-700 dark:text-amber-300 active:scale-95 transition"
                    title={t('monthTapWeekHint')}
                  >
                    <span className="text-[9px] font-bold opacity-75">
                      {isAr ? 'أ' : 'W'}
                    </span>
                    <span className="text-xs font-extrabold tabular-nums">
                      {formatDigits(
                        row.weekNumber,
                        settings.language,
                        settings.numberStyle
                      )}
                    </span>
                  </button>

                  {/* 7 Day Cells */}
                  {row.cells.map((cell) => {
                    const isSelected = cell.iso === selectedDate;
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        onClick={() => openDayScreen(cell.iso)}
                        className={`min-h-[54px] rounded-xl border p-1 flex flex-col items-center justify-between transition active:scale-95 relative ${getCellStateStyle(
                          cell
                        )} ${
                          cell.isToday
                            ? 'ring-2 ring-amber-500 font-extrabold'
                            : ''
                        } ${
                          isSelected && !cell.isToday
                            ? 'ring-1 ring-slate-900 dark:ring-slate-200'
                            : ''
                        }`}
                      >
                        <div className="w-full flex items-center justify-between px-0.5">
                          <span
                            className={`text-xs font-extrabold tabular-nums leading-none ${
                              cell.isToday
                                ? 'text-amber-600 dark:text-amber-400'
                                : ''
                            }`}
                          >
                            {formatDigits(
                              cell.dayNumber,
                              settings.language,
                              settings.numberStyle
                            )}
                          </span>
                          {cell.isFriday && cell.inCurrentMonth && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
                              title={t('fridayBadge')}
                            />
                          )}
                        </div>

                        {/* Small Habit Marks Dots */}
                        {cell.habitMarks.length > 0 ? (
                          <div className="flex items-center justify-center gap-0.5 flex-wrap max-w-full px-0.5 my-0.5">
                            {cell.habitMarks.slice(0, 4).map((m) => (
                              <span
                                key={m.habitId}
                                className="w-1.5 h-1.5 rounded-full shrink-0 transition"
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
                        ) : (
                          <span className="h-1.5" />
                        )}

                        {/* Bottom Thin Completion Bar */}
                        {cell.scheduledCount > 0 && !cell.isFuture ? (
                          <div className="w-full h-1 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                cell.state === 'good'
                                  ? 'bg-emerald-500'
                                  : cell.state === 'mixed'
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{ width: `${cell.percent}%` }}
                            />
                          </div>
                        ) : (
                          <div className="w-full h-1" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>

        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 pt-1">
          {t('monthTapWeekHint')}
        </p>
      </DesignCard>

      {/* Slim Collapsible Month Goals Section under the grid */}
      <DesignCard className="p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setGoalsExpanded((prev) => !prev)}
            className="flex-1 min-h-[38px] flex items-center justify-between gap-2 text-start"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {t('monthGoalsCollapsedTitle')}
              </span>
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 tabular-nums shrink-0">
                {formatDigits(
                  `${doneMonthGoals}/${monthGoals.length}`,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="w-16 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${monthGoalsPercent}%` }}
                />
              </div>
              {goalsExpanded ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => openGoalEditor(null, 'month', monthKey)}
            className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 active:scale-95 transition"
            aria-label="New month goal"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {goalsExpanded && (
          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
            <form
              onSubmit={handleQuickAddMonthGoal}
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
                aria-label="Add Month Goal"
              >
                <CornerDownLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
            </form>

            {monthGoals.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 py-1 text-center">
                {t('goalEmptyTitle')}
              </p>
            ) : (
              <div className="space-y-1.5">
                {monthGoals.map((goal) => (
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
          </div>
        )}
      </DesignCard>

      {/* Month Picker & Days Status Modal (lists days with good/mixed/bad marked) */}
      <AnimatePresence>
        {showMonthDaysModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
            onClick={() => setShowMonthDaysModal(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[80vh] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3 shadow-2xl"
            >
              <SectionHeader
                title={`${t('monthPickerTitle')} (${formatPeriodKeyLabel(
                  'month',
                  monthKey,
                  settings.language,
                  settings.numberStyle
                )})`}
                action={
                  <button
                    type="button"
                    onClick={() => setShowMonthDaysModal(false)}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                }
              />

              {/* Quick Month Jump inside Modal */}
              <div className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/70 p-2 rounded-2xl">
                <button
                  type="button"
                  onClick={() => handleChangeMonth(-1)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold shadow-2xs"
                >
                  {isAr ? 'الشهر السابق' : 'Vorheriger'}
                </button>
                <span className="text-xs font-extrabold">
                  {formatPeriodKeyLabel(
                    'month',
                    monthKey,
                    settings.language,
                    settings.numberStyle
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => handleChangeMonth(1)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold shadow-2xs"
                >
                  {isAr ? 'الشهر التالي' : 'Nächster'}
                </button>
              </div>

              <div className="overflow-y-auto space-y-1.5 pr-1">
                {allCurrentMonthDays.map((cell) => {
                  const dt = parseISODate(cell.iso);
                  const headerInfo = formatTodayHeaderDate(
                    dt,
                    settings.language,
                    settings.numberStyle
                  );
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => {
                        setShowMonthDaysModal(false);
                        openDayScreen(cell.iso);
                      }}
                      className="w-full min-h-[46px] px-3 py-2 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 hover:border-amber-500 flex items-center justify-between gap-2 text-start transition"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-3 h-3 rounded-full shrink-0 ${
                            cell.state === 'good'
                              ? 'bg-emerald-500'
                              : cell.state === 'mixed'
                              ? 'bg-amber-500'
                              : cell.state === 'bad' && !cell.isFuture
                              ? 'bg-rose-500'
                              : 'bg-slate-300 dark:bg-slate-700'
                          }`}
                        />
                        <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                          {headerInfo.weekday} · {headerInfo.dateText}
                        </span>
                      </div>

                      <span className="text-xs font-extrabold tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                        {cell.scheduledCount > 0
                          ? formatDigits(
                              `${cell.completedCount}/${cell.scheduledCount} (${cell.percent}%)`,
                              settings.language,
                              settings.numberStyle
                            )
                          : t('monthStateEmpty')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Streak & Character Studio Drawer */}
      <StreakStudioModal
        isOpen={showStreakStudio}
        onClose={() => setShowStreakStudio(false)}
        habits={habits}
        streakDetailsByHabit={streakDetailsByHabit}
        freezeSummary={freezeSummary}
        selectedDate={selectedDate}
        language={settings.language}
        numberStyle={settings.numberStyle}
        motionTier={settings.motionTier}
        onActivateManualFreeze={handleActivateManualFreeze}
        onChangeMotionTier={handleChangeMotionTier}
      />
    </div>
  );
};
