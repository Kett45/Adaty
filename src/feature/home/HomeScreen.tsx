import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CornerDownLeft,
  Edit2,
  FileText,
  Flame,
  LayoutGrid,
  Lock,
  Pin,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Target,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import { PWAInstallBanner } from '../../core/PWAInstallBanner';
import {
  addDaysISO,
  formatDigits,
  formatHHMMDisplay,
  getWeekDatesForISO,
  toISODate,
} from '../../core/dateUtils';
import {
  calculateDayScore,
  isHabitEntryCompleted,
  isHabitScheduledForDate,
  isTimeBoundWindowExpired,
} from '../../core/habitUtils';
import {
  getMonthKeyFromISO,
  getKeepColorStyle,
} from '../../core/goalNoteUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { DayEntry, Habit, MotionTier } from '../../data/models';
import { DayScoreCard } from './DayScoreCard';
import { HabitIconBadge } from '../habits/HabitIconBadge';
import { NumberChooserModal } from '../habits/NumberChooserModal';
import { CompactGoalRow } from '../goals/KeepChecklistComponents';
import {
  consumePendingWidgetCheckAnimation,
  PendingWidgetSyncEvent,
} from '../widgets/widgetStorage';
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
  HabitFlameBadge,
  MilestoneCelebrationItem,
  MilestoneCelebrationModal,
  StreakStudioModal,
} from '../streak/FlameMascotComponents';

export const HomeScreen: React.FC = () => {
  const {
    settings,
    slots,
    habits,
    dayEntries,
    goals,
    notes,
    selectedDate,
    setSelectedDate,
    navigate,
    openHabitEditor,
    openGoalEditor,
    openNoteEditor,
    toggleCheckHabit,
    setNumberHabitValue,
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
  const currentMonthKey = getMonthKeyFromISO(selectedDate);

  const [numberModalHabit, setNumberModalHabit] = useState<Habit | null>(null);
  const [quickGoalText, setQuickGoalText] = useState<string>('');
  const [widgetSyncEvent, setWidgetSyncEvent] =
    useState<PendingWidgetSyncEvent | null>(null);
  const [showStreakStudio, setShowStreakStudio] = useState(false);
  const [freezeWallet, setFreezeWallet] = useState<FreezeWalletState>(() =>
    loadFreezeWallet(currentMonthKey)
  );
  const [milestoneQueue, setMilestoneQueue] = useState<
    MilestoneCelebrationItem[]
  >([]);

  useEffect(() => {
    const ev = consumePendingWidgetCheckAnimation();
    if (ev) {
      setWidgetSyncEvent(ev);
      const timerId = window.setTimeout(() => setWidgetSyncEvent(null), 3500);
      return () => window.clearTimeout(timerId);
    }
  }, []);

  const freezeSummary = useMemo(
    () =>
      calculateMonthlyFreezeSummary(
        currentMonthKey,
        habits,
        dayEntries,
        freezeWallet,
        todayISO
      ),
    [currentMonthKey, habits, dayEntries, freezeWallet, todayISO]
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

  // Queue milestone celebrations (3, 7, 14, 30, 60, 100) without stacking modals
  useEffect(() => {
    const newItems: MilestoneCelebrationItem[] = [];
    const celebratedSet = new Set(freezeWallet.celebratedMilestones);

    for (const h of habits) {
      const det = streakDetailsByHabit[h.id];
      if (det && det.milestoneReachedToday) {
        const key = `${h.id}_${det.milestoneReachedToday}_${selectedDate}`;
        if (!celebratedSet.has(key)) {
          newItems.push({
            key,
            habitName: h.name,
            streak: det.streak,
            level: det.level,
          });
        }
      }
    }

    if (newItems.length > 0) {
      setMilestoneQueue((prev) => {
        const existingKeys = new Set(prev.map((i) => i.key));
        const toAdd = newItems.filter((i) => !existingKeys.has(i.key));
        return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
      });
    }
  }, [habits, streakDetailsByHabit, selectedDate, freezeWallet.celebratedMilestones]);

  const handleDismissCurrentMilestone = () => {
    if (milestoneQueue.length === 0) return;
    const current = milestoneQueue[0];
    const nextWallet: FreezeWalletState = {
      ...freezeWallet,
      celebratedMilestones: [
        ...freezeWallet.celebratedMilestones,
        current.key,
      ],
    };
    setFreezeWallet(nextWallet);
    saveFreezeWallet(nextWallet);
    setMilestoneQueue((prev) => prev.slice(1));
  };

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
  const anyMelting = useMemo(
    () => Object.values(streakDetailsByHabit).some((d) => d.isMeltingToday),
    [streakDetailsByHabit]
  );
  const anyAtRisk = useMemo(
    () => Object.values(streakDetailsByHabit).some((d) => d.isAtRiskToday),
    [streakDetailsByHabit]
  );

  const weekDays = useMemo(
    () =>
      getWeekDatesForISO(
        selectedDate,
        settings.firstDayOfWeek,
        settings.language
      ),
    [selectedDate, settings.firstDayOfWeek, settings.language]
  );

  // Build map of entries for selectedDate
  const entriesForSelectedDate = useMemo(() => {
    const map: Record<string, DayEntry> = {};
    for (const entry of dayEntries) {
      if (entry.date === selectedDate) {
        map[entry.habitId] = entry;
      }
    }
    return map;
  }, [dayEntries, selectedDate]);

  // Day Score computation
  const dayScore = useMemo(
    () => calculateDayScore(habits, entriesForSelectedDate, selectedDate),
    [habits, entriesForSelectedDate, selectedDate]
  );

  // Day Goals for selectedDate
  const dayGoals = useMemo(
    () =>
      goals
        .filter(
          (g) =>
            g.scope === 'day' &&
            g.periodKey === selectedDate &&
            !g.archived
        )
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return a.order - b.order;
        }),
    [goals, selectedDate]
  );

  // Day Notes attached to selectedDate
  const dayNotes = useMemo(
    () =>
      notes
        .filter((n) => n.date === selectedDate && !n.archived)
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        }),
    [notes, selectedDate]
  );

  const isSelectedFuture = selectedDate > todayISO;
  const isSelectedPast = selectedDate < todayISO;
  const isEditingAllowed = isSelectedFuture
    ? settings.allowCheckFutureDays
    : isSelectedPast
    ? settings.allowEditPastDays
    : true;

  const handleHabitTap = (habit: Habit) => {
    if (!isEditingAllowed) {
      showToast(
        isSelectedFuture
          ? t('futureDayLockedToast')
          : t('pastDayLockedToast')
      );
      return;
    }

    if (habit.type === 'number') {
      setNumberModalHabit(habit);
    } else {
      toggleCheckHabit(selectedDate, habit.id);
    }
  };

  const handleQuickAddDayGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickGoalText.trim()) return;
    await quickAddGoal(quickGoalText, 'day', selectedDate);
    setQuickGoalText('');
  };

  const shiftWeek = (deltaDays: number) => {
    setSelectedDate(addDaysISO(selectedDate, deltaDays));
  };

  const doneDayGoalsCount = dayGoals.filter((g) => g.done).length;

  return (
    <div className="space-y-4">
      <PWAInstallBanner />

      {/* Block 1: Week Date Scroller (Saturday start, Friday accented, Past/Future rules) */}
      <DesignCard className="p-3">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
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
              onClick={() => shiftWeek(7)}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
              aria-label="Next week"
            >
              {isAr ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>

          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
            {formatDigits(
              selectedDate,
              settings.language,
              settings.numberStyle
            )}
          </span>

          {selectedDate !== todayISO ? (
            <button
              type="button"
              onClick={() => setSelectedDate(todayISO)}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold active:scale-95 transition"
            >
              {t('todayBtn')}
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigate('widgets-gallery')}
                className="min-h-[36px] px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
                title={t('screenWidgetsGallery')}
              >
                <LayoutGrid className="w-3.5 h-3.5 text-amber-500" />
                <span>{isAr ? 'الويدجتس' : 'Widgets'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('habits-manager')}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center active:scale-95 transition"
                title={t('screenHabitsManager')}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-500" />
              </button>
            </div>
          )}
        </div>

        {/* Matching Animation Banner when returning from a Widget check */}
        <AnimatePresence>
          {widgetSyncEvent && (
            <motion.div
              initial={
                motionCfg.tier === 'off'
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.92, y: -8 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={motionCfg.springTransition}
              className="mb-2.5 px-3 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-between gap-2 text-emerald-900 dark:text-emerald-200"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="text-xs font-extrabold truncate">
                  {t('widgetCheckSyncedBanner')} ({widgetSyncEvent.lastTitle})
                </span>
              </div>
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 stroke-[3]" />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((day) => {
            const isSelected = day.iso === selectedDate;
            const isLocked =
              (day.isFuture && !settings.allowCheckFutureDays) ||
              (day.isPast && !settings.allowEditPastDays);

            return (
              <button
                key={day.iso}
                type="button"
                onClick={() => setSelectedDate(day.iso)}
                className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center p-1 border transition active:scale-95 ${
                  isSelected
                    ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950 font-extrabold shadow-sm'
                    : day.isFriday
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300 font-bold'
                    : day.isToday
                    ? 'bg-slate-100 dark:bg-slate-800 border-amber-500/60 text-slate-900 dark:text-slate-100 font-bold'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-medium'
                }`}
              >
                <span className="text-[10px] truncate">{day.shortName}</span>
                <div className="flex items-center gap-0.5 mt-0.5">
                  <span className="text-xs font-extrabold tabular-nums">
                    {formatDigits(
                      day.dayNumber,
                      settings.language,
                      settings.numberStyle
                    )}
                  </span>
                  {isLocked && (
                    <Lock className="w-2.5 h-2.5 opacity-60 shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {isSelectedFuture && !settings.allowCheckFutureDays && (
          <div className="mt-2.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{t('futureDayLockedBanner')}</span>
          </div>
        )}
        {isSelectedPast && settings.allowEditPastDays && (
          <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{t('pastDayBanner')}</span>
          </div>
        )}
      </DesignCard>

      {/* Block 2: Animated Day Score Ring, Streak Flame & Mascot Companion */}
      <DayScoreCard
        scheduledCount={dayScore.scheduledCount}
        completedCount={dayScore.completedCount}
        percent={dayScore.percent}
        isPerfectDay={dayScore.isPerfectDay}
        bestStreakDetail={bestStreakDetail}
        anyFrozen={anyFrozen}
        anyMelting={anyMelting}
        anyAtRisk={anyAtRisk}
        freezeSummary={freezeSummary}
        onOpenStreakStudio={() => setShowStreakStudio(true)}
      />

      {/* Block 3: Today's Habits Grouped by Ordered Slot */}
      {dayScore.scheduledCount === 0 ? (
        <DesignCard className="text-center py-6 px-4 space-y-3">
          <div className="flex justify-center">
            <AnimatedMascotAvatar
              level="ember"
              mood="sleepy"
              isFrozen={false}
              motionTier={settings.motionTier}
              size="lg"
            />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              {t('noHabitsYetTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
              {t('noHabitsYetSub')}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
            <PrimaryButton
              onClick={() => openHabitEditor(null, slots[0]?.id || null)}
              className="w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{t('addFirstHabitBtn')}</span>
            </PrimaryButton>
            {habits.length > 0 && (
              <SecondaryButton
                onClick={() => navigate('habits-manager')}
                className="w-full sm:w-auto"
              >
                <SlidersHorizontal className="w-4 h-4 text-amber-500" />
                <span>{t('manageHabitsBtn')}</span>
              </SecondaryButton>
            )}
          </div>
        </DesignCard>
      ) : (
        <div className="space-y-3">
          {slots.map((slot) => {
            const slotHabits = habits
              .filter(
                (h) =>
                  h.slotId === slot.id &&
                  isHabitScheduledForDate(
                    h,
                    selectedDate,
                    entriesForSelectedDate[h.id]
                  )
              )
              .sort((a, b) => a.order - b.order);

            const slotDoneCount = slotHabits.filter((h) =>
              isHabitEntryCompleted(h, entriesForSelectedDate[h.id])
            ).length;

            return (
              <DesignCard key={slot.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {isAr ? slot.nameAr : slot.nameDe}
                    </h3>
                    <span aria-hidden="true" className="text-xs text-slate-400">
                      ·
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {formatHHMMDisplay(
                        slot.time,
                        settings.language,
                        settings.timeFormat,
                        settings.numberStyle
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatDigits(
                        `${slotDoneCount}/${slotHabits.length}`,
                        settings.language,
                        settings.numberStyle
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => openHabitEditor(null, slot.id)}
                      className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-bold text-slate-700 dark:text-slate-200 transition active:scale-95"
                    >
                      {t('addHabitToSlotBtn')}
                    </button>
                  </div>
                </div>

                {slotHabits.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500 py-1 px-1">
                    {t('slotEmptyHint')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {slotHabits.map((habit) => {
                      const entry = entriesForSelectedDate[habit.id];
                      const completed = isHabitEntryCompleted(habit, entry);
                      const streakDetail = streakDetailsByHabit[habit.id];
                      const { expired } = isTimeBoundWindowExpired(
                        habit,
                        slots,
                        selectedDate,
                        new Date()
                      );
                      const isMissedWindow =
                        habit.timing === 'timeBound' && expired && !completed;

                      return (
                        <motion.div
                          key={habit.id}
                          layout={motionCfg.tier !== 'off'}
                          transition={motionCfg.springTransition}
                          className={`rounded-2xl border p-2.5 flex items-center justify-between gap-2.5 transition ${
                            completed
                              ? 'bg-slate-900/5 dark:bg-amber-500/10 border-slate-900/20 dark:border-amber-500/40'
                              : isMissedWindow
                              ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50'
                              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-800'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleHabitTap(habit)}
                            className="flex-1 min-h-[48px] flex items-center gap-3 text-start min-w-0 focus:outline-none"
                          >
                            <HabitIconBadge
                              icon={habit.icon}
                              color={habit.color}
                            />

                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-sm font-bold truncate transition ${
                                  completed
                                    ? 'line-through text-slate-400 dark:text-slate-400'
                                    : 'text-slate-900 dark:text-slate-100'
                                }`}
                              >
                                {habit.name}
                              </p>

                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                {isMissedWindow ? (
                                  <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3 shrink-0" />
                                    <span>{t('timeBoundExpiredBadge')}</span>
                                  </span>
                                ) : (
                                  <span>
                                    {habit.timing === 'timeBound'
                                      ? t('timeBoundBadge')
                                      : t('flexibleBadge')}
                                  </span>
                                )}

                                {streakDetail &&
                                  (streakDetail.level !== 'none' ||
                                    streakDetail.isFrozen) && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <HabitFlameBadge
                                        detail={streakDetail}
                                        language={settings.language}
                                        numberStyle={settings.numberStyle}
                                        motionTier={settings.motionTier}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setShowStreakStudio(true);
                                        }}
                                      />
                                    </>
                                  )}
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openHabitEditor(habit.id)}
                              className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 flex items-center justify-center transition"
                              aria-label={t('screenHabitEditor')}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            {habit.type === 'check' ? (
                              <motion.button
                                type="button"
                                whileTap={
                                  motionCfg.tier === 'off'
                                    ? undefined
                                    : { scale: 0.86 }
                                }
                                onClick={() => handleHabitTap(habit)}
                                className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-colors ${
                                  completed
                                    ? 'bg-slate-950 dark:bg-slate-950 border-slate-950 dark:border-amber-400 text-white shadow-md'
                                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent hover:border-amber-500'
                                }`}
                                aria-label={habit.name}
                              >
                                <svg
                                  className="w-6 h-6"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <motion.path
                                    d="M5 13l4 4L19 7"
                                    initial={false}
                                    animate={{
                                      pathLength: completed ? 1 : 0,
                                      opacity: completed ? 1 : 0,
                                    }}
                                    transition={{
                                      duration:
                                        motionCfg.tier === 'off' ? 0.01 : 0.22,
                                      ease: 'easeOut',
                                    }}
                                  />
                                </svg>
                              </motion.button>
                            ) : (
                              <motion.button
                                type="button"
                                whileTap={
                                  motionCfg.tier === 'off'
                                    ? undefined
                                    : { scale: 0.9 }
                                }
                                onClick={() => handleHabitTap(habit)}
                                className={`min-w-[54px] h-12 px-2.5 rounded-2xl border-2 flex flex-col items-center justify-center tabular-nums transition ${
                                  completed
                                    ? 'bg-slate-950 dark:bg-slate-950 border-slate-950 dark:border-amber-400 text-white shadow-md'
                                    : entry?.numberValue &&
                                      entry.numberValue > 0
                                    ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                <span className="text-xs font-extrabold leading-none">
                                  {formatDigits(
                                    entry?.numberValue ?? 0,
                                    settings.language,
                                    settings.numberStyle
                                  )}
                                </span>
                                {habit.targetValue && habit.targetValue > 0 ? (
                                  <span className="text-[10px] opacity-75 leading-none mt-1">
                                    /
                                    {formatDigits(
                                      habit.targetValue,
                                      settings.language,
                                      settings.numberStyle
                                    )}
                                  </span>
                                ) : null}
                              </motion.button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </DesignCard>
            );
          })}
        </div>
      )}

      {/* Block 4: Phase 3 Goals Block on Home (Compact ~40dp rows + Quick Add) */}
      <DesignCard className="space-y-2.5">
        <SectionHeader
          title={`${t('homeGoalsBlockTitle')} (${formatDigits(
            `${doneDayGoalsCount}/${dayGoals.length}`,
            settings.language,
            settings.numberStyle
          )})`}
          action={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openGoalEditor(null, 'day', selectedDate)}
                className="min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => navigate('goals-list')}
                className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                {t('screenGoalsList')}
              </button>
            </div>
          }
        />

        <form
          onSubmit={handleQuickAddDayGoal}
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
            aria-label="Add Day Goal"
          >
            <CornerDownLeft className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>

        {dayGoals.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {dayGoals.map((goal) => (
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

      {/* Block 5: Phase 3 Notes Block on Home (Notes attached to selectedDate) */}
      <DesignCard className="space-y-2.5">
        <SectionHeader
          title={`${t('homeNotesBlockTitle')} (${formatDigits(
            dayNotes.length,
            settings.language,
            settings.numberStyle
          )})`}
          action={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => openNoteEditor(null, selectedDate)}
                className="min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => navigate('notes-list')}
                className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                {t('notesAllBtn')}
              </button>
            </div>
          }
        />

        {dayNotes.length === 0 ? (
          <SecondaryButton
            onClick={() => openNoteEditor(null, selectedDate)}
            className="w-full justify-between"
          >
            <span className="flex items-center gap-2 truncate">
              <FileText className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="truncate">{t('noteNewBtn')}</span>
            </span>
            <Target className="w-4 h-4 text-slate-400 shrink-0" />
          </SecondaryButton>
        ) : (
          <div className="space-y-2">
            {dayNotes.map((note) => {
              const colorStyle = getKeepColorStyle(note.color);
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => openNoteEditor(note.id)}
                  className={`w-full rounded-2xl border ${colorStyle.bgClass} ${colorStyle.borderClass} p-3 text-start space-y-1.5 transition hover:border-amber-500/50`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      dir="auto"
                      className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate"
                    >
                      {note.title || t('noteTitlePlaceholder')}
                    </span>
                    {note.pinned && (
                      <Pin className="w-3 h-3 text-amber-500 shrink-0 rotate-45" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    {note.blocks.slice(0, 3).map((b) => (
                      <div
                        key={b.id}
                        dir="auto"
                        className={`text-xs flex items-center gap-1.5 truncate ${
                          b.indent === 1 ? 'ps-3' : ''
                        } ${
                          b.type === 'checkbox' && b.done
                            ? 'line-through text-slate-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {b.type === 'bullet' && (
                          <span className="text-amber-500 font-bold">•</span>
                        )}
                        {b.type === 'checkbox' && (
                          <span
                            className={`w-3 h-3 rounded-xs border flex items-center justify-center shrink-0 ${
                              b.done
                                ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950'
                                : 'border-slate-400'
                            }`}
                          >
                            {b.done && (
                              <Check className="w-2 h-2 stroke-[3]" />
                            )}
                          </span>
                        )}
                        <span className="truncate">{b.text}</span>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </DesignCard>

      {/* Number Chooser Modal */}
      <AnimatePresence>
        {numberModalHabit && (
          <NumberChooserModal
            habit={numberModalHabit}
            currentValue={
              entriesForSelectedDate[numberModalHabit.id]?.numberValue
            }
            onSelectValue={(val) =>
              setNumberHabitValue(selectedDate, numberModalHabit.id, val)
            }
            onClose={() => setNumberModalHabit(null)}
          />
        )}
      </AnimatePresence>

      {/* Queued Milestone Celebrations (3, 7, 14, 30, 60, 100 days) */}
      <MilestoneCelebrationModal
        queue={milestoneQueue}
        language={settings.language}
        numberStyle={settings.numberStyle}
        motionTier={settings.motionTier}
        onDismissCurrent={handleDismissCurrentMilestone}
      />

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
