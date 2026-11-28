import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CornerDownLeft,
  Edit2,
  File,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Flame,
  Lock,
  Mic,
  Pin,
  Play,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import { formatFileSize } from '../../core/calendarUtils';
import {
  addDaysISO,
  formatDigits,
  formatHHMMDisplay,
  formatTodayHeaderDate,
  parseISODate,
  toISODate,
} from '../../core/dateUtils';
import {
  getKeepColorStyle,
  getMonthKeyFromISO,
} from '../../core/goalNoteUtils';
import {
  calculateDayScore,
  isHabitEntryCompleted,
  isHabitScheduledForDate,
  isTimeBoundWindowExpired,
} from '../../core/habitUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { Attachment, DayEntry, Habit, MotionTier } from '../../data/models';
import { CompactGoalRow } from '../goals/KeepChecklistComponents';
import { HabitIconBadge } from '../habits/HabitIconBadge';
import { NumberChooserModal } from '../habits/NumberChooserModal';
import { DayScoreCard } from '../home/DayScoreCard';
import { DayTimelineCard } from './DayTimelineCard';
import {
  calculateMonthlyFreezeSummary,
  computeHabitStreakDetail,
  FreezeWalletState,
  HabitStreakDetail,
  loadFreezeWallet,
  saveFreezeWallet,
} from '../streak/streakSystem';
import {
  HabitFlameBadge,
  StreakStudioModal,
} from '../streak/FlameMascotComponents';

type DayFileFilter = 'all' | 'voice' | 'photos' | 'files';

export const DayScreen: React.FC = () => {
  const {
    settings,
    slots,
    habits,
    dayEntries,
    dayNotes,
    goals,
    notes,
    attachments,
    voiceNotes,
    photos,
    selectedDate,
    setSelectedDate,
    goBack,
    navigate,
    openHabitEditor,
    openGoalEditor,
    openNoteEditor,
    openFileOpener,
    openVoiceRecordingForContext,
    openQuickCameraForContext,
    openAudioPlayer,
    openPhotoViewer,
    toggleCheckHabit,
    setNumberHabitValue,
    quickAddGoal,
    toggleGoalDone,
    deleteGoalWithUndo,
    saveDayQuickNote,
    deleteAttachmentWithUndo,
    deleteVoiceNoteWithUndo,
    deletePhotoWithUndo,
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
  const [fileFilter, setFileFilter] = useState<DayFileFilter>('all');
  const [showStreakStudio, setShowStreakStudio] = useState(false);
  const [freezeWallet, setFreezeWallet] = useState<FreezeWalletState>(() =>
    loadFreezeWallet(currentMonthKey)
  );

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

  // Day quick note state synced to selectedDate
  const existingDayNote = useMemo(
    () => dayNotes.find((d) => d.date === selectedDate)?.text || '',
    [dayNotes, selectedDate]
  );
  const [quickNoteDraft, setQuickNoteDraft] = useState<string>(existingDayNote);

  useEffect(() => {
    setQuickNoteDraft(existingDayNote);
  }, [existingDayNote, selectedDate]);

  const handleQuickNoteChange = (val: string) => {
    setQuickNoteDraft(val);
    saveDayQuickNote(selectedDate, val);
  };

  const entriesForDate = useMemo(() => {
    const map: Record<string, DayEntry> = {};
    for (const e of dayEntries) {
      if (e.date === selectedDate) {
        map[e.habitId] = e;
      }
    }
    return map;
  }, [dayEntries, selectedDate]);

  const dayScore = useMemo(
    () => calculateDayScore(habits, entriesForDate, selectedDate),
    [habits, entriesForDate, selectedDate]
  );

  const dayGoals = useMemo(
    () =>
      goals
        .filter(
          (g) =>
            g.scope === 'day' && g.periodKey === selectedDate && !g.archived
        )
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return a.order - b.order;
        }),
    [goals, selectedDate]
  );

  const attachedNotes = useMemo(
    () =>
      notes
        .filter((n) => n.date === selectedDate && !n.archived)
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.updatedAt.localeCompare(a.updatedAt);
        }),
    [notes, selectedDate]
  );

  const dayAttachments = useMemo(
    () => attachments.filter((a) => a.date === selectedDate),
    [attachments, selectedDate]
  );

  const dayVoiceNotes = useMemo(
    () => voiceNotes.filter((v) => v.date === selectedDate),
    [voiceNotes, selectedDate]
  );

  const dayPhotos = useMemo(
    () => photos.filter((p) => p.date === selectedDate),
    [photos, selectedDate]
  );

  const totalDayFilesCount =
    dayVoiceNotes.length + dayPhotos.length + dayAttachments.length;

  const filteredAttachments = useMemo(() => {
    if (fileFilter === 'all') return dayAttachments;
    if (fileFilter === 'voice') {
      return dayAttachments.filter((a) => a.type === 'audio');
    }
    if (fileFilter === 'photos') {
      return dayAttachments.filter((a) => a.type === 'image');
    }
    return dayAttachments.filter(
      (a) => a.type !== 'audio' && a.type !== 'image'
    );
  }, [dayAttachments, fileFilter]);

  const showVoiceSection = fileFilter === 'all' || fileFilter === 'voice';
  const showPhotosSection = fileFilter === 'all' || fileFilter === 'photos';
  const showAttachmentsSection =
    fileFilter === 'all' ||
    fileFilter === 'files' ||
    filteredAttachments.length > 0;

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

  const dt = parseISODate(selectedDate);
  const headerInfo = formatTodayHeaderDate(
    dt,
    settings.language,
    settings.numberStyle
  );

  const getAttachmentIcon = (type: Attachment['type']) => {
    if (type === 'image') return <FileImage className="w-4 h-4 text-emerald-500" />;
    if (type === 'audio') return <FileAudio className="w-4 h-4 text-amber-500" />;
    if (type === 'video') return <FileVideo className="w-4 h-4 text-violet-500" />;
    if (type === 'pdf' || type === 'text')
      return <FileText className="w-4 h-4 text-rose-500" />;
    return <File className="w-4 h-4 text-sky-500" />;
  };

  return (
    <div className="space-y-4">
      {/* Top Day Header with Date Navigation */}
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
              {headerInfo.weekday}
            </h1>
            <p className="text-xs font-bold text-amber-600 dark:text-amber-400 truncate">
              {headerInfo.dateText}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
              aria-label="Previous day"
            >
              {isAr ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
              aria-label="Next day"
            >
              {isAr ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Past / Future Editing Rule Banner */}
        {isSelectedFuture && !settings.allowCheckFutureDays && (
          <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{t('futureDayLockedBanner')}</span>
          </div>
        )}
        {isSelectedPast && settings.allowEditPastDays && (
          <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{t('pastDayBanner')}</span>
          </div>
        )}
      </DesignCard>

      {/* Day Score Ring, Streak Flame & Mascot Companion */}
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

      {/* Phase 8: 24-Hour Day Timeline with Gliding Arrow & Sleep Shading */}
      <DayTimelineCard dateISO={selectedDate} />

      {/* Slots with Habits & Add Habit to this Day */}
      <div className="space-y-3">
        {slots.map((slot) => {
          const slotHabits = habits
            .filter(
              (h) =>
                h.slotId === slot.id &&
                isHabitScheduledForDate(h, selectedDate, entriesForDate[h.id])
            )
            .sort((a, b) => a.order - b.order);

          const slotDoneCount = slotHabits.filter((h) =>
            isHabitEntryCompleted(h, entriesForDate[h.id])
          ).length;

          return (
            <DesignCard key={slot.id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {isAr ? slot.nameAr : slot.nameDe}
                  </h3>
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
                    const entry = entriesForDate[habit.id];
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
                      <div
                        key={habit.id}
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
                          className="flex-1 min-h-[48px] flex items-center gap-3 text-start min-w-0"
                        >
                          <HabitIconBadge
                            icon={habit.icon}
                            color={habit.color}
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-bold truncate ${
                                completed
                                  ? 'line-through text-slate-400'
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
                                    <span>·</span>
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
                            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center"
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
                                  ? 'bg-slate-950 border-slate-950 dark:border-amber-400 text-white shadow-md'
                                  : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent'
                              }`}
                            >
                              <Check className="w-6 h-6 stroke-[3]" />
                            </motion.button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleHabitTap(habit)}
                              className={`min-w-[54px] h-12 px-2.5 rounded-2xl border-2 flex flex-col items-center justify-center tabular-nums transition ${
                                completed
                                  ? 'bg-slate-950 border-slate-950 dark:border-amber-400 text-white shadow-md'
                                  : entry?.numberValue && entry.numberValue > 0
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
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </DesignCard>
          );
        })}
      </div>

      {/* Day Goals Section */}
      <DesignCard className="space-y-2.5">
        <SectionHeader
          title={`${t('homeGoalsBlockTitle')} (${formatDigits(
            `${dayGoals.filter((g) => g.done).length}/${dayGoals.length}`,
            settings.language,
            settings.numberStyle
          )})`}
          action={
            <button
              type="button"
              onClick={() => openGoalEditor(null, 'day', selectedDate)}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('goalNewFullBtn')}</span>
            </button>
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

      {/* Day Notes (Quick Day Note + Google-Keep-style Notes of the Day) */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={`${t('homeNotesBlockTitle')} (${formatDigits(
            attachedNotes.length,
            settings.language,
            settings.numberStyle
          )})`}
          action={
            <button
              type="button"
              onClick={() => openNoteEditor(null, selectedDate)}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold"
            >
              {t('noteNewBtn')}
            </button>
          }
        />

        {/* Quick Auto-Saved Day Note Field */}
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('dayQuickNoteTitle')}
          </label>
          <textarea
            dir="auto"
            rows={2}
            value={quickNoteDraft}
            onChange={(e) => handleQuickNoteChange(e.target.value)}
            placeholder={t('dayQuickNotePlaceholder')}
            className="w-full rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-2.5 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:border-amber-500 resize-none"
          />
        </div>

        {/* Attached Google-Keep-style Notes */}
        {attachedNotes.length > 0 && (
          <div className="space-y-2">
            {attachedNotes.map((note) => {
              const colorStyle = getKeepColorStyle(note.color);
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => openNoteEditor(note.id)}
                  className={`w-full rounded-2xl border ${colorStyle.bgClass} ${colorStyle.borderClass} p-3 text-start space-y-1 transition hover:border-amber-500/50`}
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
                        className="text-xs text-slate-600 dark:text-slate-300 truncate"
                      >
                        {b.type === 'bullet' ? '• ' : ''}
                        {b.text}
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </DesignCard>

      {/* Day Files Section (All / Voice / Photos / Files) */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={`${t('dayFilesTitle')} (${formatDigits(
            totalDayFilesCount,
            settings.language,
            settings.numberStyle
          )})`}
          action={
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={openVoiceRecordingForContext}
                className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center active:scale-95 transition"
                title={t('screenVoiceRecording')}
              >
                <Mic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={openQuickCameraForContext}
                className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center active:scale-95 transition"
                title={t('screenQuickCamera')}
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('share-intake')}
                className="min-h-[32px] px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>+</span>
              </button>
            </div>
          }
        />

        {/* 4 Filter Tabs: All / Voice / Photos / Files with counts */}
        <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800/90 p-1 rounded-2xl">
          {(
            [
              {
                id: 'all',
                label: t('dayFilesFilterAll'),
                count: totalDayFilesCount,
              },
              {
                id: 'voice',
                label: t('dayFilesFilterVoice'),
                count: dayVoiceNotes.length,
              },
              {
                id: 'photos',
                label: t('dayFilesFilterPhotos'),
                count: dayPhotos.length,
              },
              {
                id: 'files',
                label: t('dayFilesFilterFiles'),
                count: dayAttachments.length,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFileFilter(tab.id)}
              className={`min-h-[36px] px-1 rounded-xl text-[11px] font-extrabold transition truncate ${
                fileFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label} (
              {formatDigits(
                tab.count,
                settings.language,
                settings.numberStyle
              )}
              )
            </button>
          ))}
        </div>

        {/* 1. Quick Camera Photos Thumbnail Grid (Newest first, lazy-loaded) */}
        {showPhotosSection && dayPhotos.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 px-1">
              {t('dayFilesFilterPhotos')} (
              {formatDigits(
                dayPhotos.length,
                settings.language,
                settings.numberStyle
              )}
              )
            </p>
            <div className="grid grid-cols-3 gap-2">
              {dayPhotos.map((ph) => (
                <div
                  key={ph.id}
                  className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-square bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => openPhotoViewer(ph.id)}
                    className="w-full h-full block focus:outline-none"
                  >
                    <img
                      src={ph.dataUrl}
                      alt={ph.caption || ph.date}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePhotoWithUndo(ph.id)}
                    className="absolute top-1.5 end-1.5 w-7 h-7 rounded-lg bg-slate-950/70 text-white hover:bg-rose-500 flex items-center justify-center transition"
                    aria-label={t('deleteBtn')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {ph.caption && (
                    <div className="absolute bottom-0 inset-x-0 bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-bold text-white truncate">
                      {ph.caption}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. Telegram-Style Voice Recordings List */}
        {showVoiceSection && dayVoiceNotes.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 px-1">
              {t('dayFilesFilterVoice')} (
              {formatDigits(
                dayVoiceNotes.length,
                settings.language,
                settings.numberStyle
              )}
              )
            </p>
            <div className="space-y-1.5">
              {dayVoiceNotes.map((vn) => {
                const sec = Math.max(1, Math.round(vn.durationMs / 1000));
                const mm = String(Math.floor(sec / 60)).padStart(2, '0');
                const ss = String(sec % 60).padStart(2, '0');
                return (
                  <div
                    key={vn.id}
                    className="min-h-[50px] rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 p-2.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => openAudioPlayer(vn.id)}
                      className="flex-1 flex items-center gap-2.5 min-w-0 text-start"
                    >
                      <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                        <Play className="w-4 h-4 fill-current" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          dir="auto"
                          className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate"
                        >
                          {vn.title}
                        </p>
                        <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                          {formatDigits(
                            `${mm}:${ss}`,
                            settings.language,
                            settings.numberStyle
                          )}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteVoiceNoteWithUndo(vn.id)}
                      className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center shrink-0 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Shared Attachments List */}
        {showAttachmentsSection && filteredAttachments.length > 0 && (
          <div className="space-y-2">
            {filteredAttachments.map((att) => (
              <div
                key={att.id}
                className="min-h-[54px] rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-2.5 flex items-center justify-between gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => openFileOpener(att.id)}
                  className="flex-1 flex items-center gap-2.5 min-w-0 text-start"
                >
                  {att.type === 'image' && att.dataUrl ? (
                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-[repeating-conic-gradient(#cbd5e1_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#334155_0%_25%,#0f172a_0%_50%)] bg-[length:10px_10px] shrink-0">
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                      {getAttachmentIcon(att.type)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p
                      dir="auto"
                      className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate"
                    >
                      {att.name}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {att.type.toUpperCase()} ·{' '}
                      {formatFileSize(
                        att.sizeBytes,
                        settings.language,
                        settings.numberStyle
                      )}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => deleteAttachmentWithUndo(att.id)}
                  className="w-9 h-9 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center shrink-0 transition"
                  aria-label={t('deleteBtn')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Empty State if no voice notes, photos, or files match the filter */}
        {((fileFilter === 'all' && totalDayFilesCount === 0) ||
          (fileFilter === 'voice' &&
            dayVoiceNotes.length === 0 &&
            filteredAttachments.length === 0) ||
          (fileFilter === 'photos' &&
            dayPhotos.length === 0 &&
            filteredAttachments.length === 0) ||
          (fileFilter === 'files' && filteredAttachments.length === 0)) && (
          <div className="text-center py-4 space-y-2.5">
            <p className="text-xs text-slate-400 dark:text-slate-500">
              {t('dayFilesEmpty')}
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <SecondaryButton onClick={openVoiceRecordingForContext}>
                <Mic className="w-3.5 h-3.5 text-amber-500" />
                <span>{t('dayFilesFilterVoice')}</span>
              </SecondaryButton>
              <SecondaryButton onClick={openQuickCameraForContext}>
                <Camera className="w-3.5 h-3.5 text-amber-500" />
                <span>{t('dayFilesFilterPhotos')}</span>
              </SecondaryButton>
              <SecondaryButton onClick={() => navigate('share-intake')}>
                <Share2 className="w-3.5 h-3.5 text-amber-500" />
                <span>{t('dayFilesFilterFiles')}</span>
              </SecondaryButton>
            </div>
          </div>
        )}
      </DesignCard>

      {/* Number Chooser Modal */}
      <AnimatePresence>
        {numberModalHabit && (
          <NumberChooserModal
            habit={numberModalHabit}
            currentValue={entriesForDate[numberModalHabit.id]?.numberValue}
            onSelectValue={(val) =>
              setNumberHabitValue(selectedDate, numberModalHabit.id, val)
            }
            onClose={() => setNumberModalHabit(null)}
          />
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
