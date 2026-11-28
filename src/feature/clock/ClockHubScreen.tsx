import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Bell,
  BellOff,
  Check,
  CheckSquare,
  Globe,
  Hourglass,
  Moon,
  MoreVertical,
  Play,
  Plus,
  ShieldAlert,
  Sparkles,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import {
  formatAlarmRepeatSummary,
  getNextAlarmRingTimestamp,
  getSoonestAlarmSummary,
} from '../../core/alarmUtils';
import {
  formatDigits,
  formatHHMMDisplay,
  getOrderedWeekdays,
} from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';
import {
  StopwatchTabView,
  TimerTabView,
  WorldClockTabView,
} from './ClockTabsViews';

type ClockHubTab = 'alarm' | 'world' | 'stopwatch' | 'timer';
type AlarmSortMode = 'nextRing' | 'time';

export const ClockHubScreen: React.FC = () => {
  const {
    settings,
    habits,
    alarms,
    wakeLockActive,
    openAlarmEditor,
    toggleAlarmEnabled,
    deleteAlarmsWithUndo,
    triggerAlarmTestRing,
    toggleBedsideWakeLock,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);

  const [activeTab, setActiveTab] = useState<ClockHubTab>('alarm');
  const [sortMode, setSortMode] = useState<AlarmSortMode>('nextRing');
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [selectionMode, setSelectionMode] = useState<boolean>(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBatteryModal, setShowBatteryModal] = useState<boolean>(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'granted'
  );

  // Live refresh every 15 seconds for "Next alarm in..." countdown
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const orderedWeekdays = useMemo(
    () => getOrderedWeekdays(settings.firstDayOfWeek, settings.language),
    [settings.firstDayOfWeek, settings.language]
  );

  const soonestSummary = useMemo(
    () =>
      getSoonestAlarmSummary(
        alarms,
        now,
        settings.language,
        settings.numberStyle,
        settings.timeFormat
      ),
    [
      alarms,
      now,
      settings.language,
      settings.numberStyle,
      settings.timeFormat,
    ]
  );

  const sortedAlarms = useMemo(() => {
    const copy = [...alarms];
    if (sortMode === 'time') {
      return copy.sort((a, b) => a.time.localeCompare(b.time));
    }
    return copy.sort((a, b) => {
      const tsA = getNextAlarmRingTimestamp(a, now);
      const tsB = getNextAlarmRingTimestamp(b, now);
      if (tsA !== null && tsB !== null) return tsA - tsB;
      if (tsA !== null) return -1;
      if (tsB !== null) return 1;
      return a.time.localeCompare(b.time);
    });
  }, [alarms, sortMode, now]);

  const handleRequestNotifications = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const res = await Notification.requestPermission();
        setNotifPerm(res);
      } catch {
        // ignore
      }
    }
  };

  const toggleSelectAlarm = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.length === 0) return;
    await deleteAlarmsWithUndo(selectedIds);
    setSelectedIds([]);
    setSelectionMode(false);
  };

  return (
    <div className="space-y-3.5">
      {/* Sub-navigation 4 Tabs (Samsung Clock Style: Alarm | World clock | Stopwatch | Timer) */}
      <DesignCard className="p-1.5">
        <div className="grid grid-cols-4 gap-1">
          {(
            [
              { id: 'alarm', label: t('clockTabAlarm'), icon: Bell },
              { id: 'world', label: t('clockTabWorld'), icon: Globe },
              { id: 'stopwatch', label: t('clockTabStopwatch'), icon: Timer },
              { id: 'timer', label: t('clockTabTimer'), icon: Hourglass },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[46px] rounded-2xl px-1.5 py-1 flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                  isActive
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-extrabold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[11px] truncate max-w-full">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </DesignCard>

      {/* TAB 1: ALARM TAB (Full Phase 5 Implementation) */}
      {activeTab === 'alarm' && (
        <div className="space-y-3.5">
          {/* Samsung Clock Centered Header Card */}
          <DesignCard className="py-5 px-4 text-center space-y-2 relative overflow-hidden">
            <motion.div
              key={soonestSummary.countdownText}
              initial={
                motionCfg.tier === 'off' ? false : { opacity: 0, y: 6 }
              }
              animate={{ opacity: 1, y: 0 }}
              className="space-y-1"
            >
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                {soonestSummary.countdownText}
              </h1>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {soonestSummary.dateTimeSubtitle}
              </p>
            </motion.div>

            {/* Top Action Row: Bedside Wake Lock + Add "+" + More "⋮" */}
            <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={toggleBedsideWakeLock}
                className={`min-h-[38px] px-2.5 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 transition active:scale-95 ${
                  wakeLockActive
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="truncate">
                  {wakeLockActive
                    ? isAr
                      ? 'ساعة السرير: نشطة'
                      : 'Nachttisch: Aktiv'
                    : isAr
                    ? 'وضع ساعة السرير'
                    : 'Nachttisch-Modus'}
                </span>
              </button>

              <div className="flex items-center gap-1.5 relative">
                {selectionMode ? (
                  <>
                    <button
                      type="button"
                      onClick={handleDeleteSelected}
                      className="min-h-[38px] px-3 rounded-xl bg-rose-500 text-white text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>
                        {t('alarmDeleteSelectedBtn')} (
                        {formatDigits(
                          selectedIds.length,
                          settings.language,
                          settings.numberStyle
                        )}
                        )
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectionMode(false);
                        setSelectedIds([]);
                      }}
                      className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openAlarmEditor(null)}
                      className="min-h-[38px] px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition shadow-xs"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                      <span>{isAr ? 'منبه' : 'Neu'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowMoreMenu((prev) => !prev)}
                      className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
                      aria-label="Alarm menu"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </>
                )}

                {/* Dropdown More Menu (Sort, Multi-select, Battery tips) */}
                {showMoreMenu && (
                  <div className="absolute top-11 end-0 z-30 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 space-y-1 text-start">
                    <button
                      type="button"
                      onClick={() => {
                        setSortMode(
                          sortMode === 'nextRing' ? 'time' : 'nextRing'
                        );
                        setShowMoreMenu(false);
                      }}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center justify-between"
                    >
                      <span>
                        {sortMode === 'nextRing'
                          ? t('alarmSortTime')
                          : t('alarmSortNextRing')}
                      </span>
                    </button>

                    {alarms.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectionMode(true);
                          setShowMoreMenu(false);
                        }}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-2"
                      >
                        <CheckSquare className="w-3.5 h-3.5 text-amber-500" />
                        <span>{t('alarmSelectMultipleBtn')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowBatteryModal(true);
                        setShowMoreMenu(false);
                      }}
                      className="w-full min-h-[40px] px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-2 text-amber-600 dark:text-amber-400"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('alarmBatteryGuideBtn')}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </DesignCard>

          {/* Notification Permission Warning Banner if not granted */}
          {notifPerm !== 'granted' && (
            <DesignCard className="p-3 bg-amber-500/10 border-amber-500/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                  {t('alarmPermissionBannerTitle')}
                </span>
              </div>
              <button
                type="button"
                onClick={handleRequestNotifications}
                className="min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold shrink-0 active:scale-95 transition"
              >
                {t('alarmPermissionGrantBtn')}
              </button>
            </DesignCard>
          )}

          {/* Stacked Alarm Cards List (Samsung Clock style) */}
          {sortedAlarms.length === 0 ? (
            <DesignCard className="py-8 px-4 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
                <BellOff className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {t('alarmEmptyTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {t('alarmEmptySub')}
                </p>
              </div>
              <PrimaryButton
                onClick={() => openAlarmEditor(null)}
                className="w-full sm:w-auto mx-auto"
              >
                <Plus className="w-4 h-4" />
                <span>{t('alarmAddBtn')}</span>
              </PrimaryButton>
            </DesignCard>
          ) : (
            <div className="space-y-2.5">
              {sortedAlarms.map((alarm) => {
                const linkedHabit = alarm.habitId
                  ? habits.find((h) => h.id === alarm.habitId)
                  : undefined;
                const isHabitMissingOrArchived =
                  Boolean(alarm.habitId) &&
                  (!linkedHabit || !linkedHabit.active);
                const isSelected = selectedIds.includes(alarm.id);
                const activeDaySet = new Set(alarm.daysOfWeek || []);

                return (
                  <motion.div
                    key={alarm.id}
                    layout={motionCfg.tier !== 'off'}
                    transition={motionCfg.springTransition}
                  >
                    <DesignCard
                      className={`p-3.5 transition ${
                        alarm.enabled
                          ? 'border-slate-200 dark:border-slate-800'
                          : 'opacity-70 bg-slate-50/80 dark:bg-slate-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        {/* Left/Start Tap Area -> Open Alarm Editor (or select in selectionMode) */}
                        <button
                          type="button"
                          onClick={() =>
                            selectionMode
                              ? toggleSelectAlarm(alarm.id)
                              : openAlarmEditor(alarm.id)
                          }
                          className="flex-1 min-w-0 text-start space-y-1 focus:outline-none"
                        >
                          {/* Optional Label with Emoji + Linked Habit Badge */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm">
                              {alarm.emoji || '⏰'}
                            </span>
                            {alarm.label ? (
                              <span
                                dir="auto"
                                className="text-xs font-extrabold text-slate-700 dark:text-slate-200 truncate max-w-[180px]"
                              >
                                {alarm.label}
                              </span>
                            ) : null}

                            {linkedHabit && linkedHabit.active && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 truncate max-w-[140px]">
                                {linkedHabit.name}
                              </span>
                            )}

                            {isHabitMissingOrArchived && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3 shrink-0" />
                                <span>{t('alarmDeletedHabitWarn')}</span>
                              </span>
                            )}
                          </div>

                          {/* Large Time Display */}
                          <div className="flex items-baseline gap-2">
                            <span
                              className={`text-2xl font-extrabold tabular-nums tracking-tight ${
                                alarm.enabled
                                  ? 'text-slate-900 dark:text-white'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {formatHHMMDisplay(
                                alarm.time,
                                settings.language,
                                settings.timeFormat,
                                settings.numberStyle
                              )}
                            </span>

                            {alarm.skipNext && alarm.enabled && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                {t('alarmSkipNextBadge')}
                              </span>
                            )}

                            {alarm.snoozedUntilMs &&
                              alarm.snoozedUntilMs > now.getTime() && (
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                                  {t('alarmSnoozedBadge')}
                                </span>
                              )}
                          </div>
                        </button>

                        {/* Right/End Area: Day dots + On/Off Toggle (or Checkbox in selectionMode) */}
                        <div className="flex flex-col items-end gap-2 shrink-0">
                          {selectionMode ? (
                            <button
                              type="button"
                              onClick={() => toggleSelectAlarm(alarm.id)}
                              className={`w-10 h-10 rounded-2xl border-2 flex items-center justify-center ${
                                isSelected
                                  ? 'bg-amber-500 border-amber-500 text-slate-950'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {isSelected && (
                                <Check className="w-5 h-5 stroke-[3]" />
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              role="switch"
                              aria-checked={alarm.enabled}
                              onClick={() => toggleAlarmEnabled(alarm.id)}
                              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                                alarm.enabled
                                  ? 'bg-amber-500 justify-end'
                                  : 'bg-slate-300 dark:bg-slate-700 justify-start'
                              }`}
                            >
                              <motion.span
                                layout
                                className="w-5 h-5 rounded-full bg-white shadow-xs"
                              />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Bottom Row inside Alarm Card: Repeat summary + 7 Day Letters with active dot above each + Quick Test Ring */}
                      <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                          {formatAlarmRepeatSummary(
                            alarm.daysOfWeek,
                            settings.firstDayOfWeek,
                            settings.language
                          )}
                        </span>

                        <div className="flex items-center gap-2">
                          {/* 7 Day letters with small dot above active days (Samsung Clock style) */}
                          <div className="flex items-center gap-1">
                            {orderedWeekdays.map((wd) => {
                              const isDayOn = activeDaySet.has(wd.index);
                              return (
                                <div
                                  key={wd.index}
                                  className="flex flex-col items-center justify-center w-4"
                                >
                                  <span
                                    className={`w-1 h-1 rounded-full mb-0.5 ${
                                      isDayOn && alarm.enabled
                                        ? 'bg-amber-500'
                                        : isDayOn
                                        ? 'bg-slate-400'
                                        : 'bg-transparent'
                                    }`}
                                  />
                                  <span
                                    className={`text-[10px] leading-none ${
                                      isDayOn
                                        ? 'font-extrabold text-amber-600 dark:text-amber-400'
                                        : 'font-medium text-slate-400 dark:text-slate-600'
                                    }`}
                                  >
                                    {wd.short.slice(0, 2)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {/* Test Ring Button & Delete icon */}
                          <button
                            type="button"
                            onClick={() => triggerAlarmTestRing(alarm.id)}
                            className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center transition"
                            title={t('alarmTestRingBtn')}
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteAlarmsWithUndo([alarm.id])}
                            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center transition"
                            title={t('deleteBtn')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </DesignCard>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WORLD CLOCK TAB (Phase 6 Implementation) */}
      {activeTab === 'world' && <WorldClockTabView />}

      {/* TAB 3: STOPWATCH TAB (Phase 6 Implementation) */}
      {activeTab === 'stopwatch' && <StopwatchTabView />}

      {/* TAB 4: TIMER TAB (Phase 6 Implementation) */}
      {activeTab === 'timer' && <TimerTabView />}

      {/* Manufacturer Battery & Reliability Guide Modal */}
      <AnimatePresence>
        {showBatteryModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
            onClick={() => setShowBatteryModal(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-2xl"
            >
              <SectionHeader
                title={t('alarmBatteryGuideTitle')}
                action={
                  <button
                    type="button"
                    onClick={() => setShowBatteryModal(false)}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                }
              />

              <div className="space-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300 leading-relaxed">
                <p className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  {t('alarmBatteryGuideStep1')}
                </p>
                <p className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
                  {t('alarmBatteryGuideStep2')}
                </p>
                <p className="p-2.5 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300">
                  {t('alarmBatteryGuideStep3')}
                </p>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                {notifPerm !== 'granted' && (
                  <PrimaryButton
                    onClick={handleRequestNotifications}
                    className="w-full"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{t('alarmPermissionGrantBtn')}</span>
                  </PrimaryButton>
                )}
                <SecondaryButton
                  onClick={() => setShowBatteryModal(false)}
                  className="w-full"
                >
                  <span>{t('closeBtn')}</span>
                </SecondaryButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
