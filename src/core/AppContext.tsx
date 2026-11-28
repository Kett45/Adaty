import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_SETTINGS,
  DEFAULT_SLOTS,
  deleteFromStore,
  getAllFromStore,
  initializeDatabaseDefaults,
  putInStore,
} from '../data/db';
import {
  AppSettings,
  Attachment,
  City,
  DayEntry,
  DayNote,
  FeedbackItem,
  Goal,
  GoalStep,
  Habit,
  Language,
  Lap,
  MotionTier,
  Note,
  Photo,
  ScreenRoute,
  Slot,
  StopwatchState,
  ThemeMode,
  TimerItem,
  TimerPreset,
  VoiceNote,
} from '../data/models';
import { StringKey, t as translate } from '../resources/strings';
import { AlarmRuntimeExtended } from './alarmUtils';
import { toISODate } from './dateUtils';
import { resolveCaptureTargetDate } from './mediaTimelineUtils';

export interface ToastAction {
  label: string;
  onAction: () => void;
}

export interface SoundSelectionDraft {
  target: 'alarm' | 'timer';
  soundType: 'system' | 'file' | 'recording';
  soundUri: string;
}

export interface BackgroundSelectionDraft {
  target: 'alarm' | 'timer';
  backgroundImageUri?: string;
}

interface AppContextValue {
  settings: AppSettings;
  slots: Slot[];
  habits: Habit[];
  dayEntries: DayEntry[];
  dayNotes: DayNote[];
  goals: Goal[];
  goalSteps: GoalStep[];
  notes: Note[];
  attachments: Attachment[];
  alarms: AlarmRuntimeExtended[];
  timers: TimerItem[];
  timerPresets: TimerPreset[];
  stopwatch: StopwatchState;
  laps: Lap[];
  cities: City[];
  voiceNotes: VoiceNote[];
  photos: Photo[];
  feedbackList: FeedbackItem[];
  selectedDate: string; // YYYY-MM-DD
  captureTargetDate: string; // YYYY-MM-DD locked by Target-Day rule
  editingHabitId: string | null;
  defaultSlotIdForNewHabit: string | null;
  editingGoalId: string | null;
  defaultGoalDraft: { scope: Goal['scope']; periodKey: string } | null;
  editingNoteId: string | null;
  defaultNoteDate: string | undefined;
  viewingAttachmentId: string | null;
  viewingVoiceNoteId: string | null;
  viewingPhotoId: string | null;
  incomingSharedText: string;
  editingAlarmId: string | null;
  ringingAlarmIds: string[];
  wakeLockActive: boolean;
  soundDraft: SoundSelectionDraft;
  backgroundDraft: BackgroundSelectionDraft;
  currentScreen: ScreenRoute;
  screenHistory: ScreenRoute[];
  isLoading: boolean;
  toastMessage: string | null;
  toastAction: ToastAction | null;
  setSelectedDate: (iso: string) => void;
  navigate: (screen: ScreenRoute) => void;
  goBack: () => void;
  openHabitEditor: (habitId?: string | null, defaultSlotId?: string | null) => void;
  openGoalEditor: (
    goalId?: string | null,
    defaultScope?: Goal['scope'],
    defaultPeriodKey?: string
  ) => void;
  openNoteEditor: (noteId?: string | null, defaultDate?: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  setLanguage: (lang: Language) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setMotionTier: (tier: MotionTier) => Promise<void>;
  updateSlots: (newSlots: Slot[]) => Promise<void>;
  addSlot: (nameAr: string, nameDe: string, time: string) => Promise<void>;
  deleteSlot: (slotId: string) => Promise<boolean>;
  saveHabit: (habit: Habit) => Promise<void>;
  reorderHabitsInSlot: (slotId: string, orderedIds: string[]) => Promise<void>;
  archiveHabit: (habitId: string, active: boolean) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  toggleCheckHabit: (dateISO: string, habitId: string) => Promise<void>;
  setNumberHabitValue: (
    dateISO: string,
    habitId: string,
    val: number | undefined
  ) => Promise<void>;
  // Phase 3 Goal actions
  saveGoalWithSteps: (goal: Goal, steps: GoalStep[]) => Promise<void>;
  quickAddGoal: (
    text: string,
    scope: Goal['scope'],
    periodKey: string
  ) => Promise<Goal>;
  toggleGoalDone: (goalId: string) => Promise<void>;
  toggleGoalStepDone: (stepId: string) => Promise<{ allCompletedNow: boolean; goalId: string }>;
  reorderGoals: (orderedIds: string[]) => Promise<void>;
  deleteGoalWithUndo: (goalId: string) => Promise<void>;
  carryOverGoals: (
    goalIds: string[],
    targetScope: Goal['scope'],
    targetPeriodKey: string
  ) => Promise<void>;
  convertStepsToGoals: (goalId: string) => Promise<void>;
  // Phase 3 Note actions
  saveNote: (note: Note) => Promise<void>;
  deleteNoteWithUndo: (noteId: string, silentIfBlank?: boolean) => Promise<void>;
  toggleNotePin: (noteId: string) => Promise<void>;
  toggleNoteArchive: (noteId: string) => Promise<void>;
  // Phase 4 Calendar, DayNotes & Attachments
  openDayScreen: (dateISO: string) => void;
  openWeekScreen: (dateISO: string) => void;
  openFileOpener: (attachmentId: string) => void;
  saveDayQuickNote: (dateISO: string, text: string) => Promise<void>;
  saveAttachments: (items: Attachment[]) => Promise<void>;
  deleteAttachmentWithUndo: (attachmentId: string) => Promise<void>;
  clearIncomingSharedText: () => void;
  // Phase 5 Clock Hub & Alarms
  openAlarmEditor: (alarmId?: string | null) => void;
  saveAlarm: (alarm: AlarmRuntimeExtended) => Promise<void>;
  toggleAlarmEnabled: (alarmId: string) => Promise<void>;
  deleteAlarmsWithUndo: (alarmIds: string[]) => Promise<void>;
  triggerAlarmTestRing: (alarmId: string) => void;
  snoozeRingingAlarm: (alarmId: string) => Promise<void>;
  dismissRingingAlarm: (alarmId: string, markHabitDone: boolean) => Promise<void>;
  toggleBedsideWakeLock: () => Promise<void>;
  // Phase 6 Sounds, Backgrounds, Timer, Stopwatch & World Clock
  openSoundPicker: (
    target: 'alarm' | 'timer',
    currentType: 'system' | 'file' | 'recording',
    currentUri: string
  ) => void;
  applySoundDraft: (
    soundType: 'system' | 'file' | 'recording',
    soundUri: string
  ) => void;
  openBackgroundPicker: (
    target: 'alarm' | 'timer',
    currentBgUri?: string
  ) => void;
  applyBackgroundDraft: (bgUri?: string) => void;
  startNewTimer: (
    durationMs: number,
    label: string,
    soundUri?: string,
    imageUri?: string
  ) => Promise<void>;
  pauseOrResumeTimer: (timerId: string) => Promise<void>;
  addOneMinuteToTimer: (timerId: string) => Promise<void>;
  dismissOrDeleteTimer: (timerId: string) => Promise<void>;
  saveTimerPreset: (label: string, durationMs: number) => Promise<void>;
  deleteTimerPreset: (presetId: string) => Promise<void>;
  startOrStopStopwatch: () => Promise<void>;
  recordStopwatchLap: () => Promise<void>;
  resetStopwatch: () => Promise<void>;
  addWorldCity: (
    nameAr: string,
    nameDe: string,
    timeZoneId: string
  ) => Promise<void>;
  removeWorldCity: (cityId: string) => Promise<void>;
  reorderWorldCities: (orderedIds: string[]) => Promise<void>;
  // Phase 8 Voice Notes & Quick Camera Photos
  openVoiceRecordingForContext: () => void;
  openQuickCameraForContext: () => void;
  openAudioPlayer: (voiceNoteId: string) => void;
  openPhotoViewer: (photoId: string) => void;
  saveVoiceNote: (note: VoiceNote) => Promise<void>;
  renameVoiceNote: (id: string, newTitle: string) => Promise<void>;
  deleteVoiceNoteWithUndo: (id: string) => Promise<void>;
  savePhoto: (photo: Photo) => Promise<void>;
  updatePhotoCaption: (id: string, caption: string) => Promise<void>;
  deletePhotoWithUndo: (id: string) => Promise<void>;
  // Phase 10 Backup Restore & Month Copy
  reloadAllDataFromDatabase: () => Promise<void>;
  copyMonthSetupToMonth: (
    sourceMonthKey: string,
    targetMonthKey: string
  ) => Promise<{ copiedHabits: number; copiedGoals: number }>;
  // Feedback
  addFeedback: (item: FeedbackItem) => Promise<void>;
  toggleFeedbackStatus: (id: string) => Promise<void>;
  deleteFeedback: (id: string) => Promise<void>;
  showToast: (msg: string, action?: ToastAction) => void;
  t: (key: StringKey) => string;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [slots, setSlots] = useState<Slot[]>(DEFAULT_SLOTS);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [dayEntries, setDayEntries] = useState<DayEntry[]>([]);
  const [dayNotes, setDayNotes] = useState<DayNote[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalSteps, setGoalSteps] = useState<GoalStep[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [alarms, setAlarms] = useState<AlarmRuntimeExtended[]>([]);
  const [timers, setTimers] = useState<TimerItem[]>([]);
  const [timerPresets, setTimerPresets] = useState<TimerPreset[]>([]);
  const [stopwatch, setStopwatch] = useState<StopwatchState>({
    id: 'main_stopwatch',
    elapsedMs: 0,
    running: false,
  });
  const [laps, setLaps] = useState<Lap[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    toISODate(new Date())
  );
  const [captureTargetDate, setCaptureTargetDate] = useState<string>(() =>
    toISODate(new Date())
  );
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [defaultSlotIdForNewHabit, setDefaultSlotIdForNewHabit] = useState<
    string | null
  >(null);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [defaultGoalDraft, setDefaultGoalDraft] = useState<{
    scope: Goal['scope'];
    periodKey: string;
  } | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [defaultNoteDate, setDefaultNoteDate] = useState<string | undefined>(
    undefined
  );
  const [viewingAttachmentId, setViewingAttachmentId] = useState<string | null>(
    null
  );
  const [viewingVoiceNoteId, setViewingVoiceNoteId] = useState<string | null>(
    null
  );
  const [viewingPhotoId, setViewingPhotoId] = useState<string | null>(null);
  const [incomingSharedText, setIncomingSharedText] = useState<string>('');
  const [editingAlarmId, setEditingAlarmId] = useState<string | null>(null);
  const [ringingAlarmIds, setRingingAlarmIds] = useState<string[]>([]);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const [soundDraft, setSoundDraft] = useState<SoundSelectionDraft>({
    target: 'alarm',
    soundType: 'system',
    soundUri: 'gentle_chime',
  });
  const [backgroundDraft, setBackgroundDraft] =
    useState<BackgroundSelectionDraft>({
      target: 'alarm',
      backgroundImageUri: 'bg:golden_dawn',
    });
  const [currentScreen, setCurrentScreen] = useState<ScreenRoute>('home');
  const [screenHistory, setScreenHistory] = useState<ScreenRoute[]>(['home']);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string, action?: ToastAction) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    setToastAction(action || null);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      setToastAction(null);
    }, 4000);
  }, []);

  // Load initial database state
  useEffect(() => {
    let mounted = true;
    Promise.all([
      initializeDatabaseDefaults(),
      getAllFromStore<Habit>('habits'),
      getAllFromStore<DayEntry>('dayEntries'),
      getAllFromStore<DayNote>('dayNotes'),
      getAllFromStore<Goal>('goals'),
      getAllFromStore<GoalStep>('goalSteps'),
      getAllFromStore<Note>('notes'),
      getAllFromStore<Attachment>('attachments'),
      getAllFromStore<AlarmRuntimeExtended>('alarms'),
      getAllFromStore<TimerItem>('timers'),
      getAllFromStore<TimerPreset>('timerPresets'),
      getAllFromStore<StopwatchState>('stopwatch'),
      getAllFromStore<Lap>('laps'),
      getAllFromStore<City>('cities'),
      getAllFromStore<VoiceNote>('voiceNotes'),
      getAllFromStore<Photo>('photos'),
    ]).then(
      async ([
        { settings: loadedSettings, slots: loadedSlots, feedbackList: loadedFeedback },
        loadedHabits,
        loadedEntries,
        loadedDayNotes,
        loadedGoals,
        loadedGoalSteps,
        loadedNotes,
        loadedAttachments,
        loadedAlarms,
        loadedTimers,
        loadedPresets,
        loadedStopwatches,
        loadedLaps,
        loadedCities,
        loadedVoiceNotes,
        loadedPhotos,
      ]) => {
        if (!mounted) return;
        setSettings(loadedSettings);
        setSlots(loadedSlots);
        loadedHabits.sort((a, b) => a.order - b.order);
        setHabits(loadedHabits);
        setDayEntries(loadedEntries);
        setDayNotes(loadedDayNotes);
        loadedGoals.sort((a, b) => a.order - b.order);
        setGoals(loadedGoals);
        loadedGoalSteps.sort((a, b) => a.order - b.order);
        setGoalSteps(loadedGoalSteps);
        loadedNotes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        setNotes(loadedNotes);
        loadedAttachments.sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        setAttachments(loadedAttachments);
        setAlarms(loadedAlarms);
        setTimers(loadedTimers);

        // Seed 4 default timer presets if none exist yet
        if (loadedPresets.length === 0) {
          const defaultPresets: TimerPreset[] = [
            { id: 'preset_5m', label: '05:00', durationMs: 5 * 60000 },
            { id: 'preset_10m', label: '10:00', durationMs: 10 * 60000 },
            { id: 'preset_15m', label: '15:00', durationMs: 15 * 60000 },
            { id: 'preset_25m', label: '25:00', durationMs: 25 * 60000 },
          ];
          for (const p of defaultPresets) {
            await putInStore('timerPresets', p);
          }
          setTimerPresets(defaultPresets);
        } else {
          setTimerPresets(loadedPresets);
        }

        if (loadedStopwatches.length > 0) {
          setStopwatch(loadedStopwatches[0]);
        }
        loadedLaps.sort((a, b) => b.index - a.index);
        setLaps(loadedLaps);
        loadedCities.sort((a, b) => a.order - b.order);
        setCities(loadedCities);
        loadedVoiceNotes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setVoiceNotes(loadedVoiceNotes);
        loadedPhotos.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setPhotos(loadedPhotos);
        setFeedbackList(loadedFeedback);

        const params = new URLSearchParams(window.location.search);
        const action = params.get('action');
        const sharedTitle = params.get('title') || '';
        const sharedText = params.get('text') || '';
        const sharedUrl = params.get('url') || '';
        const combinedShared = [sharedTitle, sharedText, sharedUrl]
          .map((s) => s.trim())
          .filter(Boolean)
          .join('\n');

        if (combinedShared) {
          setIncomingSharedText(combinedShared);
          setCurrentScreen('share-intake');
        } else if (action === 'new-note') {
          setEditingNoteId(null);
          setDefaultNoteDate(toISODate(new Date()));
          setCurrentScreen('note-editor');
        } else if (action === 'record-voice') {
          setCurrentScreen('voice-recording');
        } else if (action === 'quick-photo') {
          setCurrentScreen('quick-camera');
        } else if (action === 'new-habit') {
          setEditingHabitId(null);
          setCurrentScreen('habit-editor');
        } else if (
          action === 'widgets' ||
          params.get('screen') === 'widgets-gallery'
        ) {
          setCurrentScreen('widgets-gallery');
        } else if (!loadedSettings.hasCompletedWelcome) {
          setCurrentScreen('welcome');
        } else {
          setCurrentScreen('home');
        }
        setIsLoading(false);
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  // Sync HTML dir, lang, theme class, and motion tier class immediately
  useEffect(() => {
    const html = document.documentElement;
    const isAr = settings.language === 'ar';
    html.lang = settings.language;
    html.dir = isAr ? 'rtl' : 'ltr';

    const prefersDark =
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldBeDark =
      settings.theme === 'dark' ||
      (settings.theme === 'system' && prefersDark);

    if (shouldBeDark) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }

    if (settings.motionTier === 'off') {
      html.classList.add('motion-off');
    } else {
      html.classList.remove('motion-off');
    }
  }, [settings.language, settings.theme, settings.motionTier]);

  const navigate = useCallback((screen: ScreenRoute) => {
    setCurrentScreen(screen);
    setScreenHistory((prev) => [...prev.slice(-15), screen]);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const goBack = useCallback(() => {
    setScreenHistory((prev) => {
      if (prev.length <= 1) {
        setCurrentScreen('home');
        return ['home'];
      }
      const nextHistory = prev.slice(0, -1);
      const target = nextHistory[nextHistory.length - 1] || 'home';
      setCurrentScreen(target);
      return nextHistory;
    });
  }, []);

  const openHabitEditor = useCallback(
    (habitId?: string | null, defaultSlotId?: string | null) => {
      setEditingHabitId(habitId || null);
      setDefaultSlotIdForNewHabit(defaultSlotId || null);
      navigate('habit-editor');
    },
    [navigate]
  );

  const openGoalEditor = useCallback(
    (
      goalId?: string | null,
      defaultScope: Goal['scope'] = 'day',
      defaultPeriodKey?: string
    ) => {
      setEditingGoalId(goalId || null);
      setDefaultGoalDraft({
        scope: defaultScope,
        periodKey:
          defaultPeriodKey ||
          (defaultScope === 'open' ? 'open' : selectedDate),
      });
      navigate('goal-editor');
    },
    [navigate, selectedDate]
  );

  const openNoteEditor = useCallback(
    (noteId?: string | null, defaultDate?: string) => {
      setEditingNoteId(noteId || null);
      setDefaultNoteDate(defaultDate);
      navigate('note-editor');
    },
    [navigate]
  );

  const updateSettings = useCallback(
    async (partial: Partial<AppSettings>) => {
      const updated: AppSettings = {
        ...settings,
        ...partial,
        id: 'app_settings',
      };
      setSettings(updated);
      await putInStore('settings', updated);
    },
    [settings]
  );

  const setLanguage = useCallback(
    async (language: Language) => {
      await updateSettings({ language });
    },
    [updateSettings]
  );

  const setTheme = useCallback(
    async (theme: ThemeMode) => {
      await updateSettings({ theme });
    },
    [updateSettings]
  );

  const setMotionTier = useCallback(
    async (motionTier: MotionTier) => {
      await updateSettings({ motionTier });
    },
    [updateSettings]
  );

  const updateSlots = useCallback(async (newSlots: Slot[]) => {
    const ordered = newSlots.map((s, idx) => ({ ...s, order: idx }));
    setSlots(ordered);
    for (const s of ordered) {
      await putInStore('slots', s);
    }
  }, []);

  const addSlot = useCallback(
    async (nameAr: string, nameDe: string, time: string) => {
      const newSlot: Slot = {
        id: `slot_${Date.now()}`,
        nameAr: nameAr.trim() || 'فترة جديدة',
        nameDe: nameDe.trim() || 'Neuer Abschnitt',
        time: time || '15:00',
        order: slots.length,
      };
      const next = [...slots, newSlot];
      setSlots(next);
      await putInStore('slots', newSlot);
    },
    [slots]
  );

  const deleteSlot = useCallback(
    async (slotId: string): Promise<boolean> => {
      if (slots.length <= 1) {
        return false;
      }
      const remaining = slots
        .filter((s) => s.id !== slotId)
        .map((s, idx) => ({ ...s, order: idx }));
      const fallbackSlotId = remaining[0].id;

      const affectedHabits = habits.filter((h) => h.slotId === slotId);
      if (affectedHabits.length > 0) {
        const updatedHabits = habits.map((h) =>
          h.slotId === slotId ? { ...h, slotId: fallbackSlotId } : h
        );
        setHabits(updatedHabits);
        for (const h of affectedHabits) {
          await putInStore('habits', { ...h, slotId: fallbackSlotId });
        }
      }

      setSlots(remaining);
      await deleteFromStore('slots', slotId);
      for (const s of remaining) {
        await putInStore('slots', s);
      }
      return true;
    },
    [slots, habits]
  );

  const saveHabit = useCallback(async (habit: Habit) => {
    await putInStore('habits', habit);
    setHabits((prev) => {
      const exists = prev.some((h) => h.id === habit.id);
      const next = exists
        ? prev.map((h) => (h.id === habit.id ? habit : h))
        : [...prev, habit];
      return [...next].sort((a, b) => a.order - b.order);
    });
  }, []);

  const reorderHabitsInSlot = useCallback(
    async (slotId: string, orderedIds: string[]) => {
      const updatedList = habits.map((h) => {
        if (h.slotId !== slotId) return h;
        const idx = orderedIds.indexOf(h.id);
        return idx >= 0 ? { ...h, order: idx } : h;
      });
      updatedList.sort((a, b) => a.order - b.order);
      setHabits(updatedList);
      for (const h of updatedList) {
        if (h.slotId === slotId) {
          await putInStore('habits', h);
        }
      }
    },
    [habits]
  );

  const archiveHabit = useCallback(
    async (habitId: string, active: boolean) => {
      const target = habits.find((h) => h.id === habitId);
      if (!target) return;
      const updated: Habit = { ...target, active };
      await putInStore('habits', updated);
      setHabits((prev) =>
        prev.map((h) => (h.id === habitId ? updated : h))
      );
    },
    [habits]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      await deleteFromStore('habits', habitId);
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
      const relatedEntries = dayEntries.filter((e) => e.habitId === habitId);
      for (const entry of relatedEntries) {
        await deleteFromStore('dayEntries', entry.id);
      }
      setDayEntries((prev) => prev.filter((e) => e.habitId !== habitId));
    },
    [dayEntries]
  );

  const toggleCheckHabit = useCallback(
    async (dateISO: string, habitId: string) => {
      const entryId = `${dateISO}_${habitId}`;
      const existing = dayEntries.find((e) => e.id === entryId);
      const previousDone = Boolean(existing?.done);
      const nextDone = !previousDone;

      const updatedEntry: DayEntry = {
        id: entryId,
        date: dateISO,
        habitId,
        done: nextDone,
        numberValue: existing?.numberValue,
        updatedAt: new Date().toISOString(),
      };

      await putInStore('dayEntries', updatedEntry);
      setDayEntries((prev) => {
        const filtered = prev.filter((e) => e.id !== entryId);
        return [...filtered, updatedEntry];
      });

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(nextDone ? 18 : 10);
        } catch {
          // ignore
        }
      }

      const msg = translate(
        settings.language,
        nextDone ? 'habitCheckedToast' : 'habitUncheckedToast'
      );
      const undoLabel = translate(settings.language, 'undoBtn');

      showToast(msg, {
        label: undoLabel,
        onAction: async () => {
          const reverted: DayEntry = {
            ...updatedEntry,
            done: previousDone,
            updatedAt: new Date().toISOString(),
          };
          await putInStore('dayEntries', reverted);
          setDayEntries((prev) => {
            const filtered = prev.filter((e) => e.id !== entryId);
            return [...filtered, reverted];
          });
        },
      });
    },
    [dayEntries, settings.language, showToast]
  );

  const setNumberHabitValue = useCallback(
    async (
      dateISO: string,
      habitId: string,
      val: number | undefined
    ) => {
      const entryId = `${dateISO}_${habitId}`;
      const existing = dayEntries.find((e) => e.id === entryId);
      const previousVal = existing?.numberValue;
      const previousDone = Boolean(existing?.done);

      const habit = habits.find((h) => h.id === habitId);
      const num = val !== undefined && val > 0 ? val : undefined;
      const isDone =
        num !== undefined
          ? habit?.targetValue && habit.targetValue > 0
            ? num >= habit.targetValue
            : num > 0
          : false;

      const updatedEntry: DayEntry = {
        id: entryId,
        date: dateISO,
        habitId,
        done: isDone,
        numberValue: num,
        updatedAt: new Date().toISOString(),
      };

      await putInStore('dayEntries', updatedEntry);
      setDayEntries((prev) => {
        const filtered = prev.filter((e) => e.id !== entryId);
        return [...filtered, updatedEntry];
      });

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(15);
        } catch {
          // ignore
        }
      }

      const msg = translate(settings.language, 'habitNumberUpdatedToast');
      const undoLabel = translate(settings.language, 'undoBtn');

      showToast(msg, {
        label: undoLabel,
        onAction: async () => {
          const reverted: DayEntry = {
            ...updatedEntry,
            done: previousDone,
            numberValue: previousVal,
            updatedAt: new Date().toISOString(),
          };
          await putInStore('dayEntries', reverted);
          setDayEntries((prev) => {
            const filtered = prev.filter((e) => e.id !== entryId);
            return [...filtered, reverted];
          });
        },
      });
    },
    [dayEntries, habits, settings.language, showToast]
  );

  // =========================================================
  // PHASE 3: GOALS & STEPS
  // =========================================================

  const saveGoalWithSteps = useCallback(
    async (goal: Goal, steps: GoalStep[]) => {
      await putInStore('goals', goal);
      setGoals((prev) => {
        const exists = prev.some((g) => g.id === goal.id);
        const next = exists
          ? prev.map((g) => (g.id === goal.id ? goal : g))
          : [...prev, goal];
        return [...next].sort((a, b) => a.order - b.order);
      });

      const oldSteps = goalSteps.filter((s) => s.goalId === goal.id);
      const nextStepIds = new Set(steps.map((s) => s.id));
      for (const old of oldSteps) {
        if (!nextStepIds.has(old.id)) {
          await deleteFromStore('goalSteps', old.id);
        }
      }

      const orderedSteps = steps.map((s, idx) => ({
        ...s,
        goalId: goal.id,
        order: idx,
      }));
      for (const s of orderedSteps) {
        await putInStore('goalSteps', s);
      }

      setGoalSteps((prev) => {
        const others = prev.filter((s) => s.goalId !== goal.id);
        return [...others, ...orderedSteps].sort((a, b) => a.order - b.order);
      });
    },
    [goalSteps]
  );

  const quickAddGoal = useCallback(
    async (
      text: string,
      scope: Goal['scope'],
      periodKey: string
    ): Promise<Goal> => {
      const countInPeriod = goals.filter(
        (g) => g.scope === scope && g.periodKey === periodKey
      ).length;
      const newGoal: Goal = {
        id: `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        scope,
        periodKey: scope === 'open' ? 'open' : periodKey,
        text: text.trim(),
        done: false,
        order: countInPeriod,
        pinned: false,
        color: 'default',
        archived: false,
        createdAt: new Date().toISOString(),
      };
      await putInStore('goals', newGoal);
      setGoals((prev) => [...prev, newGoal]);
      return newGoal;
    },
    [goals]
  );

  const toggleGoalDone = useCallback(
    async (goalId: string) => {
      const target = goals.find((g) => g.id === goalId);
      if (!target) return;
      const updated: Goal = { ...target, done: !target.done };
      await putInStore('goals', updated);
      setGoals((prev) =>
        prev.map((g) => (g.id === goalId ? updated : g))
      );
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(15);
        } catch {
          // ignore
        }
      }
    },
    [goals]
  );

  const toggleGoalStepDone = useCallback(
    async (
      stepId: string
    ): Promise<{ allCompletedNow: boolean; goalId: string }> => {
      const targetStep = goalSteps.find((s) => s.id === stepId);
      if (!targetStep) return { allCompletedNow: false, goalId: '' };

      const nextDone = !targetStep.done;
      const updatedStep: GoalStep = { ...targetStep, done: nextDone };
      await putInStore('goalSteps', updatedStep);

      const updatedAllSteps = goalSteps.map((s) =>
        s.id === stepId ? updatedStep : s
      );
      setGoalSteps(updatedAllSteps);

      const siblings = updatedAllSteps.filter(
        (s) => s.goalId === targetStep.goalId
      );
      const allCompletedNow =
        nextDone && siblings.length > 0 && siblings.every((s) => s.done);

      return { allCompletedNow, goalId: targetStep.goalId };
    },
    [goalSteps]
  );

  const reorderGoals = useCallback(
    async (orderedIds: string[]) => {
      const updated = goals.map((g) => {
        const idx = orderedIds.indexOf(g.id);
        return idx >= 0 ? { ...g, order: idx } : g;
      });
      updated.sort((a, b) => a.order - b.order);
      setGoals(updated);
      for (const g of updated) {
        if (orderedIds.includes(g.id)) {
          await putInStore('goals', g);
        }
      }
    },
    [goals]
  );

  const deleteGoalWithUndo = useCallback(
    async (goalId: string) => {
      const targetGoal = goals.find((g) => g.id === goalId);
      if (!targetGoal) return;
      const targetSteps = goalSteps.filter((s) => s.goalId === goalId);
      const linkedChildren = goals.filter((g) => g.parentGoalId === goalId);

      // Unlink children safely so they are never orphaned or lost
      for (const child of linkedChildren) {
        const unlinked: Goal = { ...child, parentGoalId: undefined };
        await putInStore('goals', unlinked);
      }

      await deleteFromStore('goals', goalId);
      for (const s of targetSteps) {
        await deleteFromStore('goalSteps', s.id);
      }

      setGoals((prev) =>
        prev
          .filter((g) => g.id !== goalId)
          .map((g) =>
            g.parentGoalId === goalId ? { ...g, parentGoalId: undefined } : g
          )
      );
      setGoalSteps((prev) => prev.filter((s) => s.goalId !== goalId));

      showToast(translate(settings.language, 'goalDeletedToast'), {
        label: translate(settings.language, 'undoBtn'),
        onAction: async () => {
          await putInStore('goals', targetGoal);
          for (const s of targetSteps) {
            await putInStore('goalSteps', s);
          }
          for (const child of linkedChildren) {
            await putInStore('goals', child);
          }
          setGoals((prev) =>
            [...prev, targetGoal]
              .map((g) => {
                const wasChild = linkedChildren.find((c) => c.id === g.id);
                return wasChild ? wasChild : g;
              })
              .sort((a, b) => a.order - b.order)
          );
          setGoalSteps((prev) =>
            [...prev, ...targetSteps].sort((a, b) => a.order - b.order)
          );
        },
      });
    },
    [goals, goalSteps, settings.language, showToast]
  );

  const carryOverGoals = useCallback(
    async (
      goalIds: string[],
      targetScope: Goal['scope'],
      targetPeriodKey: string
    ) => {
      const updatedGoals = goals.map((g) => {
        if (!goalIds.includes(g.id)) return g;
        return {
          ...g,
          scope: targetScope,
          periodKey: targetPeriodKey,
          carriedOverFrom: g.carriedOverFrom || g.periodKey,
        };
      });
      setGoals(updatedGoals);
      for (const g of updatedGoals) {
        if (goalIds.includes(g.id)) {
          await putInStore('goals', g);
        }
      }
      showToast(translate(settings.language, 'savedToast'));
    },
    [goals, settings.language, showToast]
  );

  const convertStepsToGoals = useCallback(
    async (goalId: string) => {
      const parentGoal = goals.find((g) => g.id === goalId);
      if (!parentGoal) return;
      const stepsToConvert = goalSteps
        .filter((s) => s.goalId === goalId && s.text.trim().length > 0)
        .sort((a, b) => a.order - b.order);

      if (stepsToConvert.length === 0) return;

      const createdGoals: Goal[] = [];
      let baseOrder = goals.filter(
        (g) =>
          g.scope === parentGoal.scope && g.periodKey === parentGoal.periodKey
      ).length;

      for (const s of stepsToConvert) {
        const newGoal: Goal = {
          id: `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          scope: parentGoal.scope,
          periodKey: parentGoal.periodKey,
          text: s.text.trim(),
          done: s.done,
          order: baseOrder++,
          parentGoalId: parentGoal.id,
          pinned: false,
          color: parentGoal.color,
          archived: false,
          createdAt: new Date().toISOString(),
        };
        await putInStore('goals', newGoal);
        createdGoals.push(newGoal);
      }

      setGoals((prev) => [...prev, ...createdGoals]);
      showToast(translate(settings.language, 'goalConvertedToast'));
    },
    [goals, goalSteps, settings.language, showToast]
  );

  // =========================================================
  // PHASE 3: NOTES (Google Keep style)
  // =========================================================

  const saveNote = useCallback(async (note: Note) => {
    const updated: Note = {
      ...note,
      updatedAt: new Date().toISOString(),
    };
    await putInStore('notes', updated);
    setNotes((prev) => {
      const exists = prev.some((n) => n.id === updated.id);
      const next = exists
        ? prev.map((n) => (n.id === updated.id ? updated : n))
        : [updated, ...prev];
      return [...next].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    });
  }, []);

  const deleteNoteWithUndo = useCallback(
    async (noteId: string, silentIfBlank = false) => {
      const target = notes.find((n) => n.id === noteId);
      await deleteFromStore('notes', noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));

      if (silentIfBlank || !target) {
        if (silentIfBlank) {
          showToast(translate(settings.language, 'noteBlankDiscardedToast'));
        }
        return;
      }

      showToast(translate(settings.language, 'noteDeletedToast'), {
        label: translate(settings.language, 'undoBtn'),
        onAction: async () => {
          await putInStore('notes', target);
          setNotes((prev) =>
            [target, ...prev].sort((a, b) =>
              b.updatedAt.localeCompare(a.updatedAt)
            )
          );
        },
      });
    },
    [notes, settings.language, showToast]
  );

  const toggleNotePin = useCallback(
    async (noteId: string) => {
      const target = notes.find((n) => n.id === noteId);
      if (!target) return;
      const updated: Note = {
        ...target,
        pinned: !target.pinned,
        updatedAt: new Date().toISOString(),
      };
      await putInStore('notes', updated);
      setNotes((prev) =>
        prev.map((n) => (n.id === noteId ? updated : n))
      );
    },
    [notes]
  );

  const toggleNoteArchive = useCallback(
    async (noteId: string) => {
      const target = notes.find((n) => n.id === noteId);
      if (!target) return;
      const updated: Note = {
        ...target,
        archived: !target.archived,
        pinned: false,
        updatedAt: new Date().toISOString(),
      };
      await putInStore('notes', updated);
      setNotes((prev) =>
        prev.map((n) => (n.id === noteId ? updated : n))
      );
    },
    [notes]
  );

  // =========================================================
  // PHASE 4: MONTH, WEEK, DAY, QUICK NOTE & ATTACHMENTS
  // =========================================================

  const openDayScreen = useCallback(
    (dateISO: string) => {
      setSelectedDate(dateISO);
      navigate('day');
    },
    [navigate]
  );

  const openWeekScreen = useCallback(
    (dateISO: string) => {
      setSelectedDate(dateISO);
      navigate('week');
    },
    [navigate]
  );

  const openFileOpener = useCallback(
    (attachmentId: string) => {
      setViewingAttachmentId(attachmentId);
      navigate('file-opener');
    },
    [navigate]
  );

  const saveDayQuickNote = useCallback(
    async (dateISO: string, text: string) => {
      const updated: DayNote = {
        date: dateISO,
        text,
        updatedAt: new Date().toISOString(),
      };
      await putInStore('dayNotes', updated);
      setDayNotes((prev) => {
        const filtered = prev.filter((d) => d.date !== dateISO);
        return [...filtered, updated];
      });
    },
    []
  );

  const saveAttachments = useCallback(async (items: Attachment[]) => {
    for (const item of items) {
      await putInStore('attachments', item);
    }
    setAttachments((prev) => {
      const ids = new Set(items.map((i) => i.id));
      const others = prev.filter((a) => !ids.has(a.id));
      return [...items, ...others].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    });
  }, []);

  const deleteAttachmentWithUndo = useCallback(
    async (attachmentId: string) => {
      const target = attachments.find((a) => a.id === attachmentId);
      if (!target) return;
      await deleteFromStore('attachments', attachmentId);
      setAttachments((prev) => prev.filter((a) => a.id !== attachmentId));

      showToast(translate(settings.language, 'fileDeletedToast'), {
        label: translate(settings.language, 'undoBtn'),
        onAction: async () => {
          await putInStore('attachments', target);
          setAttachments((prev) =>
            [target, ...prev].sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            )
          );
        },
      });
    },
    [attachments, settings.language, showToast]
  );

  const clearIncomingSharedText = useCallback(() => {
    setIncomingSharedText('');
  }, []);

  // =========================================================
  // PHASE 5: CLOCK HUB & ALARM ENGINE
  // =========================================================

  const openAlarmEditor = useCallback(
    (alarmId?: string | null) => {
      setEditingAlarmId(alarmId || null);
      const target = alarmId ? alarms.find((a) => a.id === alarmId) : null;
      setSoundDraft({
        target: 'alarm',
        soundType: target?.soundType || 'system',
        soundUri: target?.soundUri || 'gentle_chime',
      });
      setBackgroundDraft({
        target: 'alarm',
        backgroundImageUri: target?.backgroundImageUri || 'bg:golden_dawn',
      });
      navigate('alarm-editor');
    },
    [alarms, navigate]
  );

  const saveAlarm = useCallback(async (alarm: AlarmRuntimeExtended) => {
    await putInStore('alarms', alarm);
    setAlarms((prev) => {
      const exists = prev.some((a) => a.id === alarm.id);
      return exists
        ? prev.map((a) => (a.id === alarm.id ? alarm : a))
        : [...prev, alarm];
    });
  }, []);

  const toggleAlarmEnabled = useCallback(
    async (alarmId: string) => {
      const target = alarms.find((a) => a.id === alarmId);
      if (!target) return;
      const nextEnabled = !target.enabled;
      const updated: AlarmRuntimeExtended = {
        ...target,
        enabled: nextEnabled,
        snoozedUntilMs: undefined,
        currentSnoozeStep: 0,
      };
      await putInStore('alarms', updated);
      setAlarms((prev) =>
        prev.map((a) => (a.id === alarmId ? updated : a))
      );
    },
    [alarms]
  );

  const deleteAlarmsWithUndo = useCallback(
    async (alarmIds: string[]) => {
      const idSet = new Set(alarmIds);
      const removed = alarms.filter((a) => idSet.has(a.id));
      if (removed.length === 0) return;

      for (const a of removed) {
        await deleteFromStore('alarms', a.id);
      }
      setAlarms((prev) => prev.filter((a) => !idSet.has(a.id)));

      showToast(translate(settings.language, 'alarmDeletedToast'), {
        label: translate(settings.language, 'undoBtn'),
        onAction: async () => {
          for (const a of removed) {
            await putInStore('alarms', a);
          }
          setAlarms((prev) => [...prev, ...removed]);
        },
      });
    },
    [alarms, settings.language, showToast]
  );

  const fireRingingAlarms = useCallback(
    (idsToFire: string[]) => {
      if (idsToFire.length === 0) return;
      setRingingAlarmIds((prev) => {
        const merged = Array.from(new Set([...prev, ...idsToFire]));
        return merged;
      });
      setCurrentScreen('alarm-ringing');

      // Also show system notification if permitted
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const firstAlarm = alarms.find((a) => a.id === idsToFire[0]);
        if (firstAlarm) {
          try {
            new Notification(
              `${firstAlarm.emoji || '⏰'} ${
                firstAlarm.label || translate(settings.language, 'clockTabAlarm')
              }`,
              {
                body: `${firstAlarm.time}`,
                tag: `adaty_alarm_${firstAlarm.id}`,
              }
            );
          } catch {
            // ignore notification errors
          }
        }
      }
    },
    [alarms, settings.language]
  );

  const triggerAlarmTestRing = useCallback(
    (alarmId: string) => {
      fireRingingAlarms([alarmId]);
    },
    [fireRingingAlarms]
  );

  const snoozeRingingAlarm = useCallback(
    async (alarmId: string) => {
      const target = alarms.find((a) => a.id === alarmId);
      if (!target) return;

      const snoozeMins = Math.max(1, target.snoozeMinutes || 5);
      const nextStep = (target.currentSnoozeStep || 0) + 1;
      const updated: AlarmRuntimeExtended = {
        ...target,
        snoozedUntilMs: Date.now() + snoozeMins * 60000,
        currentSnoozeStep: nextStep,
      };
      await putInStore('alarms', updated);
      setAlarms((prev) =>
        prev.map((a) => (a.id === alarmId ? updated : a))
      );

      setRingingAlarmIds((prev) => {
        const remaining = prev.filter((id) => id !== alarmId);
        if (remaining.length === 0) {
          setCurrentScreen('clock-hub');
        }
        return remaining;
      });
    },
    [alarms]
  );

  const dismissRingingAlarm = useCallback(
    async (alarmId: string, markHabitDone: boolean) => {
      const target = alarms.find((a) => a.id === alarmId);
      if (target) {
        const isOneTime =
          !target.daysOfWeek || target.daysOfWeek.length === 0;
        const updated: AlarmRuntimeExtended = {
          ...target,
          enabled: isOneTime ? false : target.enabled,
          snoozedUntilMs: undefined,
          currentSnoozeStep: 0,
        };
        await putInStore('alarms', updated);
        setAlarms((prev) =>
          prev.map((a) => (a.id === alarmId ? updated : a))
        );

        if (markHabitDone && target.habitId) {
          const linkedHabit = habits.find(
            (h) => h.id === target.habitId && h.active
          );
          if (linkedHabit) {
            const todayISO = toISODate(new Date());
            const entryId = `${todayISO}_${linkedHabit.id}`;
            const existing = dayEntries.find((e) => e.id === entryId);
            const targetNum =
              linkedHabit.type === 'number'
                ? linkedHabit.targetValue && linkedHabit.targetValue > 0
                  ? linkedHabit.targetValue
                  : (existing?.numberValue || 0) + 1
                : existing?.numberValue;

            const newEntry: DayEntry = {
              id: entryId,
              date: todayISO,
              habitId: linkedHabit.id,
              done: true,
              numberValue: targetNum,
              updatedAt: new Date().toISOString(),
            };
            await putInStore('dayEntries', newEntry);
            setDayEntries((prev) => [
              ...prev.filter((e) => e.id !== entryId),
              newEntry,
            ]);
            showToast(
              translate(settings.language, 'alarmHabitCompletedByAlarmToast')
            );
          }
        }
      }

      setRingingAlarmIds((prev) => {
        const remaining = prev.filter((id) => id !== alarmId);
        if (remaining.length === 0) {
          setCurrentScreen('clock-hub');
        }
        return remaining;
      });
    },
    [alarms, habits, dayEntries, settings.language, showToast]
  );

  const toggleBedsideWakeLock = useCallback(async () => {
    if (wakeLockActive) {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // ignore
        }
        wakeLockRef.current = null;
      }
      setWakeLockActive(false);
      return;
    }

    try {
      const nav = navigator as unknown as {
        wakeLock?: {
          request: (
            type: 'screen'
          ) => Promise<{ release: () => Promise<void> }>;
        };
      };
      if (nav.wakeLock) {
        const sentinel = await nav.wakeLock.request('screen');
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        return;
      }
    } catch {
      // Fallback: even if browser blocks wakeLock in iframe, toggle bedside indicator
    }
    setWakeLockActive((prev) => !prev);
  }, [wakeLockActive]);

  // Background 1-second alarm scheduler polling loop
  useEffect(() => {
    if (isLoading || alarms.length === 0) return;

    const checkAlarms = async () => {
      const now = new Date();
      const currentHH = String(now.getHours()).padStart(2, '0');
      const currentMM = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${currentHH}:${currentMM}`;
      const minuteKey = `${toISODate(now)}_${currentHHMM}`;
      const currentDayOfWeek = now.getDay();

      const dueIds: string[] = [];

      for (const alarm of alarms) {
        if (!alarm.enabled) continue;
        if (ringingAlarmIds.includes(alarm.id)) continue;

        // 1. Check if snoozed alarm is due now
        if (alarm.snoozedUntilMs && now.getTime() >= alarm.snoozedUntilMs) {
          const clearedSnooze: AlarmRuntimeExtended = {
            ...alarm,
            snoozedUntilMs: undefined,
            lastFiredMinuteKey: minuteKey,
          };
          await putInStore('alarms', clearedSnooze);
          setAlarms((prev) =>
            prev.map((a) => (a.id === alarm.id ? clearedSnooze : a))
          );
          dueIds.push(alarm.id);
          continue;
        }

        // 2. Check normal schedule match
        if (alarm.time !== currentHHMM) continue;
        if (alarm.lastFiredMinuteKey === minuteKey) continue;

        const isScheduledToday =
          !alarm.daysOfWeek ||
          alarm.daysOfWeek.length === 0 ||
          alarm.daysOfWeek.includes(currentDayOfWeek);

        if (!isScheduledToday) continue;

        // Handle skipNext: consume skipNext without ringing this minute
        if (alarm.skipNext) {
          const consumedSkip: AlarmRuntimeExtended = {
            ...alarm,
            skipNext: false,
            lastFiredMinuteKey: minuteKey,
          };
          await putInStore('alarms', consumedSkip);
          setAlarms((prev) =>
            prev.map((a) => (a.id === alarm.id ? consumedSkip : a))
          );
          continue;
        }

        const markedFired: AlarmRuntimeExtended = {
          ...alarm,
          lastFiredMinuteKey: minuteKey,
          currentSnoozeStep: 0,
        };
        await putInStore('alarms', markedFired);
        setAlarms((prev) =>
          prev.map((a) => (a.id === alarm.id ? markedFired : a))
        );
        dueIds.push(alarm.id);
      }

      if (dueIds.length > 0) {
        fireRingingAlarms(dueIds);
      }
    };

    const intervalId = window.setInterval(checkAlarms, 1500);
    return () => window.clearInterval(intervalId);
  }, [isLoading, alarms, ringingAlarmIds, fireRingingAlarms]);

  // =========================================================
  // PHASE 6: SOUNDS, BACKGROUNDS, TIMERS, STOPWATCH & WORLD CLOCK
  // =========================================================

  const openSoundPicker = useCallback(
    (
      target: 'alarm' | 'timer',
      currentType: 'system' | 'file' | 'recording',
      currentUri: string
    ) => {
      setSoundDraft({
        target,
        soundType: currentType,
        soundUri: currentUri || 'gentle_chime',
      });
      navigate('sound-picker');
    },
    [navigate]
  );

  const applySoundDraft = useCallback(
    (soundType: 'system' | 'file' | 'recording', soundUri: string) => {
      setSoundDraft((prev) => ({
        ...prev,
        soundType,
        soundUri,
      }));
    },
    []
  );

  const openBackgroundPicker = useCallback(
    (target: 'alarm' | 'timer', currentBgUri?: string) => {
      setBackgroundDraft({
        target,
        backgroundImageUri: currentBgUri || 'bg:golden_dawn',
      });
      navigate('background-picker');
    },
    [navigate]
  );

  const applyBackgroundDraft = useCallback((bgUri?: string) => {
    setBackgroundDraft((prev) => ({
      ...prev,
      backgroundImageUri: bgUri,
    }));
  }, []);

  const startNewTimer = useCallback(
    async (
      durationMs: number,
      label: string,
      soundUri = 'gentle_chime',
      imageUri = 'bg:golden_dawn'
    ) => {
      if (durationMs <= 0) return;
      const nowMs = Date.now();
      const newTimer: TimerItem = {
        id: `timer_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
        label: label.trim(),
        durationMs,
        endTimestamp: nowMs + durationMs,
        remainingMs: durationMs,
        state: 'running',
        soundUri,
        imageUri,
      };
      await putInStore('timers', newTimer);
      setTimers((prev) => [newTimer, ...prev]);
    },
    []
  );

  const pauseOrResumeTimer = useCallback(
    async (timerId: string) => {
      const target = timers.find((t) => t.id === timerId);
      if (!target) return;
      const nowMs = Date.now();

      if (target.state === 'running') {
        const rem = Math.max(
          0,
          (target.endTimestamp || nowMs) - nowMs
        );
        const paused: TimerItem = {
          ...target,
          state: 'paused',
          remainingMs: rem,
          endTimestamp: undefined,
        };
        await putInStore('timers', paused);
        setTimers((prev) =>
          prev.map((item) => (item.id === timerId ? paused : item))
        );
      } else if (target.state === 'paused') {
        const resumed: TimerItem = {
          ...target,
          state: 'running',
          endTimestamp: nowMs + target.remainingMs,
        };
        await putInStore('timers', resumed);
        setTimers((prev) =>
          prev.map((item) => (item.id === timerId ? resumed : item))
        );
      }
    },
    [timers]
  );

  const addOneMinuteToTimer = useCallback(
    async (timerId: string) => {
      const target = timers.find((t) => t.id === timerId);
      if (!target) return;
      const addMs = 60000;
      const nowMs = Date.now();

      const updated: TimerItem =
        target.state === 'running'
          ? {
              ...target,
              durationMs: target.durationMs + addMs,
              endTimestamp: (target.endTimestamp || nowMs) + addMs,
              remainingMs:
                Math.max(0, (target.endTimestamp || nowMs) - nowMs) + addMs,
            }
          : {
              ...target,
              state: target.state === 'ringing' ? 'running' : target.state,
              durationMs: target.durationMs + addMs,
              remainingMs: target.remainingMs + addMs,
              endTimestamp:
                target.state === 'ringing' ? nowMs + addMs : undefined,
            };

      await putInStore('timers', updated);
      setTimers((prev) =>
        prev.map((item) => (item.id === timerId ? updated : item))
      );
    },
    [timers]
  );

  const dismissOrDeleteTimer = useCallback(async (timerId: string) => {
    await deleteFromStore('timers', timerId);
    setTimers((prev) => prev.filter((item) => item.id !== timerId));
  }, []);

  const saveTimerPreset = useCallback(
    async (label: string, durationMs: number) => {
      if (durationMs <= 0) return;
      const preset: TimerPreset = {
        id: `preset_${Date.now()}`,
        label: label.trim(),
        durationMs,
      };
      await putInStore('timerPresets', preset);
      setTimerPresets((prev) => [preset, ...prev]);
    },
    []
  );

  const deleteTimerPreset = useCallback(async (presetId: string) => {
    await deleteFromStore('timerPresets', presetId);
    setTimerPresets((prev) => prev.filter((p) => p.id !== presetId));
  }, []);

  // Poll running timers every 500ms based on endTimestamp (survives sleep/background)
  useEffect(() => {
    if (isLoading || timers.length === 0) return;
    const hasRunning = timers.some((t) => t.state === 'running');
    if (!hasRunning) return;

    const tickTimers = async () => {
      const nowMs = Date.now();
      let changed = false;
      const updatedList: TimerItem[] = [];

      for (const item of timers) {
        if (item.state === 'running' && item.endTimestamp) {
          const rem = item.endTimestamp - nowMs;
          if (rem <= 0) {
            changed = true;
            const ringingItem: TimerItem = {
              ...item,
              state: 'ringing',
              remainingMs: 0,
              endTimestamp: undefined,
            };
            await putInStore('timers', ringingItem);
            updatedList.push(ringingItem);

            // System notification
            if (
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              try {
                new Notification(
                  `⏳ ${
                    item.label ||
                    translate(settings.language, 'timerRingingTitle')
                  }`,
                  {
                    body: translate(settings.language, 'timerRingingTitle'),
                    tag: `adaty_timer_${item.id}`,
                  }
                );
              } catch {
                // ignore
              }
            }
          } else {
            updatedList.push({ ...item, remainingMs: rem });
          }
        } else {
          updatedList.push(item);
        }
      }

      if (changed) {
        setTimers(updatedList);
      }
    };

    const id = window.setInterval(tickTimers, 500);
    return () => window.clearInterval(id);
  }, [isLoading, timers, settings.language]);

  // Stopwatch actions (timestamp-based so it keeps running while closed)
  const startOrStopStopwatch = useCallback(async () => {
    const nowMs = Date.now();
    if (stopwatch.running) {
      const added = stopwatch.startTimestamp
        ? Math.max(0, nowMs - stopwatch.startTimestamp)
        : 0;
      const stopped: StopwatchState = {
        id: 'main_stopwatch',
        elapsedMs: stopwatch.elapsedMs + added,
        startTimestamp: undefined,
        running: false,
      };
      await putInStore('stopwatch', stopped);
      setStopwatch(stopped);
    } else {
      const started: StopwatchState = {
        id: 'main_stopwatch',
        elapsedMs: stopwatch.elapsedMs,
        startTimestamp: nowMs,
        running: true,
      };
      await putInStore('stopwatch', started);
      setStopwatch(started);
    }
  }, [stopwatch]);

  const recordStopwatchLap = useCallback(async () => {
    const nowMs = Date.now();
    const currentTotal =
      stopwatch.elapsedMs +
      (stopwatch.running && stopwatch.startTimestamp
        ? Math.max(0, nowMs - stopwatch.startTimestamp)
        : 0);
    if (currentTotal <= 0) return;

    const previousTotal = laps.length > 0 ? laps[0].totalMs : 0;
    const lapMs = Math.max(10, currentTotal - previousTotal);
    const nextIndex = laps.length + 1;

    const newLap: Lap = {
      id: `lap_${nowMs}_${nextIndex}`,
      index: nextIndex,
      lapMs,
      totalMs: currentTotal,
    };
    await putInStore('laps', newLap);
    setLaps((prev) => [newLap, ...prev]);
  }, [stopwatch, laps]);

  const resetStopwatch = useCallback(async () => {
    const resetState: StopwatchState = {
      id: 'main_stopwatch',
      elapsedMs: 0,
      startTimestamp: undefined,
      running: false,
    };
    await putInStore('stopwatch', resetState);
    setStopwatch(resetState);

    for (const l of laps) {
      await deleteFromStore('laps', l.id);
    }
    setLaps([]);
  }, [laps]);

  // World Clock City actions
  const addWorldCity = useCallback(
    async (nameAr: string, nameDe: string, timeZoneId: string) => {
      const newCity: City = {
        id: `city_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        nameAr,
        nameDe,
        timeZoneId,
        order: cities.length,
      };
      await putInStore('cities', newCity);
      setCities((prev) => [...prev, newCity]);
    },
    [cities.length]
  );

  const removeWorldCity = useCallback(async (cityId: string) => {
    await deleteFromStore('cities', cityId);
    setCities((prev) => prev.filter((c) => c.id !== cityId));
  }, []);

  const reorderWorldCities = useCallback(
    async (orderedIds: string[]) => {
      const updated = cities.map((c) => {
        const idx = orderedIds.indexOf(c.id);
        return idx >= 0 ? { ...c, order: idx } : c;
      });
      updated.sort((a, b) => a.order - b.order);
      setCities(updated);
      for (const c of updated) {
        await putInStore('cities', c);
      }
    },
    [cities]
  );

  // =========================================================
  // PHASE 8: VOICE NOTES & QUICK CAMERA PHOTOS
  // =========================================================

  const openVoiceRecordingForContext = useCallback(() => {
    const targetISO = resolveCaptureTargetDate(currentScreen, selectedDate);
    setCaptureTargetDate(targetISO);
    navigate('voice-recording');
  }, [currentScreen, selectedDate, navigate]);

  const openQuickCameraForContext = useCallback(() => {
    const targetISO = resolveCaptureTargetDate(currentScreen, selectedDate);
    setCaptureTargetDate(targetISO);
    navigate('quick-camera');
  }, [currentScreen, selectedDate, navigate]);

  const openAudioPlayer = useCallback(
    (voiceNoteId: string) => {
      setViewingVoiceNoteId(voiceNoteId);
      navigate('audio-player');
    },
    [navigate]
  );

  const openPhotoViewer = useCallback(
    (photoId: string) => {
      setViewingPhotoId(photoId);
      navigate('photo-viewer');
    },
    [navigate]
  );

  const saveVoiceNote = useCallback(async (note: VoiceNote) => {
    await putInStore('voiceNotes', note);
    setVoiceNotes((prev) => {
      const filtered = prev.filter((v) => v.id !== note.id);
      return [note, ...filtered].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    });
  }, []);

  const renameVoiceNote = useCallback(
    async (id: string, newTitle: string) => {
      const existing = voiceNotes.find((v) => v.id === id);
      if (!existing) return;
      const updated: VoiceNote = {
        ...existing,
        title: newTitle.trim() || existing.title,
      };
      await putInStore('voiceNotes', updated);
      setVoiceNotes((prev) =>
        prev.map((v) => (v.id === id ? updated : v))
      );
    },
    [voiceNotes]
  );

  const deleteVoiceNoteWithUndo = useCallback(
    async (id: string) => {
      const target = voiceNotes.find((v) => v.id === id);
      if (!target) return;
      await deleteFromStore('voiceNotes', id);
      setVoiceNotes((prev) => prev.filter((v) => v.id !== id));

      showToast(translate(settings.language, 'fileDeletedToast'), {
        label: translate(settings.language, 'undoBtn'),
        onAction: async () => {
          await putInStore('voiceNotes', target);
          setVoiceNotes((prev) =>
            [target, ...prev].sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            )
          );
        },
      });
    },
    [voiceNotes, settings.language, showToast]
  );

  const savePhoto = useCallback(async (photo: Photo) => {
    await putInStore('photos', photo);
    setPhotos((prev) => {
      const filtered = prev.filter((p) => p.id !== photo.id);
      return [photo, ...filtered].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
    });
  }, []);

  const updatePhotoCaption = useCallback(
    async (id: string, caption: string) => {
      const existing = photos.find((p) => p.id === id);
      if (!existing) return;
      const updated: Photo = { ...existing, caption };
      await putInStore('photos', updated);
      setPhotos((prev) => prev.map((p) => (p.id === id ? updated : p)));
    },
    [photos]
  );

  const deletePhotoWithUndo = useCallback(
    async (id: string) => {
      const target = photos.find((p) => p.id === id);
      if (!target) return;
      await deleteFromStore('photos', id);
      setPhotos((prev) => prev.filter((p) => p.id !== id));

      showToast(translate(settings.language, 'fileDeletedToast'), {
        label: translate(settings.language, 'undoBtn'),
        onAction: async () => {
          await putInStore('photos', target);
          setPhotos((prev) =>
            [target, ...prev].sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            )
          );
        },
      });
    },
    [photos, settings.language, showToast]
  );

  // =========================================================
  // FEEDBACK
  // =========================================================

  const addFeedback = useCallback(async (item: FeedbackItem) => {
    await putInStore('feedback', item);
    setFeedbackList((prev) => [item, ...prev]);
  }, []);

  const toggleFeedbackStatus = useCallback(
    async (id: string) => {
      const existing = feedbackList.find((f) => f.id === id);
      if (!existing) return;
      const updated: FeedbackItem = {
        ...existing,
        status: existing.status === 'new' ? 'done' : 'new',
      };
      await putInStore('feedback', updated);
      setFeedbackList((prev) =>
        prev.map((f) => (f.id === id ? updated : f))
      );
    },
    [feedbackList]
  );

  const deleteFeedback = useCallback(async (id: string) => {
    await deleteFromStore('feedback', id);
    setFeedbackList((prev) => prev.filter((f) => f.id !== id));
  }, []);

  // =========================================================
  // PHASE 10: RELOAD AFTER RESTORE & COPY MONTH SETUP
  // =========================================================

  const reloadAllDataFromDatabase = useCallback(async () => {
    const [
      { settings: loadedSettings, slots: loadedSlots, feedbackList: loadedFeedback },
      loadedHabits,
      loadedEntries,
      loadedDayNotes,
      loadedGoals,
      loadedGoalSteps,
      loadedNotes,
      loadedAttachments,
      loadedAlarms,
      loadedTimers,
      loadedPresets,
      loadedStopwatches,
      loadedLaps,
      loadedCities,
      loadedVoiceNotes,
      loadedPhotos,
    ] = await Promise.all([
      initializeDatabaseDefaults(),
      getAllFromStore<Habit>('habits'),
      getAllFromStore<DayEntry>('dayEntries'),
      getAllFromStore<DayNote>('dayNotes'),
      getAllFromStore<Goal>('goals'),
      getAllFromStore<GoalStep>('goalSteps'),
      getAllFromStore<Note>('notes'),
      getAllFromStore<Attachment>('attachments'),
      getAllFromStore<AlarmRuntimeExtended>('alarms'),
      getAllFromStore<TimerItem>('timers'),
      getAllFromStore<TimerPreset>('timerPresets'),
      getAllFromStore<StopwatchState>('stopwatch'),
      getAllFromStore<Lap>('laps'),
      getAllFromStore<City>('cities'),
      getAllFromStore<VoiceNote>('voiceNotes'),
      getAllFromStore<Photo>('photos'),
    ]);

    setSettings(loadedSettings);
    setSlots(loadedSlots);
    loadedHabits.sort((a, b) => a.order - b.order);
    setHabits(loadedHabits);
    setDayEntries(loadedEntries);
    setDayNotes(loadedDayNotes);
    loadedGoals.sort((a, b) => a.order - b.order);
    setGoals(loadedGoals);
    loadedGoalSteps.sort((a, b) => a.order - b.order);
    setGoalSteps(loadedGoalSteps);
    loadedNotes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    setNotes(loadedNotes);
    loadedAttachments.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setAttachments(loadedAttachments);
    setAlarms(loadedAlarms);
    setTimers(loadedTimers);
    setTimerPresets(loadedPresets);
    if (loadedStopwatches.length > 0) {
      setStopwatch(loadedStopwatches[0]);
    }
    loadedLaps.sort((a, b) => b.index - a.index);
    setLaps(loadedLaps);
    loadedCities.sort((a, b) => a.order - b.order);
    setCities(loadedCities);
    loadedVoiceNotes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setVoiceNotes(loadedVoiceNotes);
    loadedPhotos.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setPhotos(loadedPhotos);
    setFeedbackList(loadedFeedback);
  }, []);

  const copyMonthSetupToMonth = useCallback(
    async (
      sourceMonthKey: string,
      targetMonthKey: string
    ): Promise<{ copiedHabits: number; copiedGoals: number }> => {
      const targetStartISO = `${targetMonthKey}-01`;
      const [ty, tm] = targetMonthKey.split('-').map(Number);
      const targetDaysCount = new Date(ty || 2026, tm || 12, 0).getDate();
      const targetEndISO = `${targetMonthKey}-${String(targetDaysCount).padStart(
        2,
        '0'
      )}`;

      let copiedHabits = 0;
      const updatedHabits = [...habits];

      for (let i = 0; i < updatedHabits.length; i++) {
        const h = updatedHabits[i];
        const belongsToSource =
          h.startDate.startsWith(sourceMonthKey) ||
          (h.startDate <= `${sourceMonthKey}-31` &&
            (!h.endDate || h.endDate >= `${sourceMonthKey}-01`));

        if (!belongsToSource) continue;

        let changed = false;
        let nextHabit = { ...h };

        if (!nextHabit.active) {
          nextHabit.active = true;
          changed = true;
        }
        if (nextHabit.startDate > targetStartISO) {
          nextHabit.startDate = targetStartISO;
          changed = true;
        }
        if (nextHabit.endDate && nextHabit.endDate < targetEndISO) {
          nextHabit.endDate = targetEndISO;
          changed = true;
        }
        if (nextHabit.scope === 'dayOnly') {
          nextHabit.scope = 'allMonth';
          nextHabit.startDate =
            nextHabit.startDate < targetStartISO
              ? nextHabit.startDate
              : targetStartISO;
          changed = true;
        }

        if (changed) {
          updatedHabits[i] = nextHabit;
          await putInStore('habits', nextHabit);
          copiedHabits++;
        } else {
          copiedHabits++;
        }
      }

      setHabits(updatedHabits);

      // Copy Month Goals & their steps from sourceMonthKey to targetMonthKey
      const sourceGoals = goals.filter(
        (g) =>
          g.scope === 'month' &&
          g.periodKey === sourceMonthKey &&
          !g.archived
      );
      const existingTargetTexts = new Set(
        goals
          .filter(
            (g) => g.scope === 'month' && g.periodKey === targetMonthKey
          )
          .map((g) => g.text.trim().toLowerCase())
      );

      let copiedGoals = 0;
      const newGoals: Goal[] = [];
      const newSteps: GoalStep[] = [];

      for (const sg of sourceGoals) {
        if (existingTargetTexts.has(sg.text.trim().toLowerCase())) {
          continue;
        }
        const newGoalId = `goal_copy_${Date.now()}_${Math.random()
          .toString(36)
          .slice(2, 7)}`;
        const clonedGoal: Goal = {
          ...sg,
          id: newGoalId,
          periodKey: targetMonthKey,
          done: false,
          carriedOverFrom: sourceMonthKey,
          createdAt: new Date().toISOString(),
        };
        await putInStore('goals', clonedGoal);
        newGoals.push(clonedGoal);
        copiedGoals++;

        const sgSteps = goalSteps.filter((st) => st.goalId === sg.id);
        for (const st of sgSteps) {
          const clonedStep: GoalStep = {
            ...st,
            id: `step_copy_${Date.now()}_${Math.random()
              .toString(36)
              .slice(2, 7)}`,
            goalId: newGoalId,
            done: false,
          };
          await putInStore('goalSteps', clonedStep);
          newSteps.push(clonedStep);
        }
      }

      if (newGoals.length > 0) {
        setGoals((prev) => [...prev, ...newGoals]);
      }
      if (newSteps.length > 0) {
        setGoalSteps((prev) => [...prev, ...newSteps]);
      }

      return { copiedHabits, copiedGoals };
    },
    [habits, goals, goalSteps]
  );

  const t = useCallback(
    (key: StringKey) => translate(settings.language, key),
    [settings.language]
  );

  return (
    <AppContext.Provider
      value={{
        settings,
        slots,
        habits,
        dayEntries,
        dayNotes,
        goals,
        goalSteps,
        notes,
        attachments,
        alarms,
        timers,
        timerPresets,
        stopwatch,
        laps,
        cities,
        voiceNotes,
        photos,
        feedbackList,
        selectedDate,
        captureTargetDate,
        editingHabitId,
        defaultSlotIdForNewHabit,
        editingGoalId,
        defaultGoalDraft,
        editingNoteId,
        defaultNoteDate,
        viewingAttachmentId,
        viewingVoiceNoteId,
        viewingPhotoId,
        incomingSharedText,
        editingAlarmId,
        ringingAlarmIds,
        wakeLockActive,
        soundDraft,
        backgroundDraft,
        currentScreen,
        screenHistory,
        isLoading,
        toastMessage,
        toastAction,
        setSelectedDate,
        navigate,
        goBack,
        openHabitEditor,
        openGoalEditor,
        openNoteEditor,
        openDayScreen,
        openWeekScreen,
        openFileOpener,
        openAlarmEditor,
        openSoundPicker,
        applySoundDraft,
        openBackgroundPicker,
        applyBackgroundDraft,
        updateSettings,
        setLanguage,
        setTheme,
        setMotionTier,
        updateSlots,
        addSlot,
        deleteSlot,
        saveHabit,
        reorderHabitsInSlot,
        archiveHabit,
        deleteHabit,
        toggleCheckHabit,
        setNumberHabitValue,
        saveGoalWithSteps,
        quickAddGoal,
        toggleGoalDone,
        toggleGoalStepDone,
        reorderGoals,
        deleteGoalWithUndo,
        carryOverGoals,
        convertStepsToGoals,
        saveNote,
        deleteNoteWithUndo,
        toggleNotePin,
        toggleNoteArchive,
        saveDayQuickNote,
        saveAttachments,
        deleteAttachmentWithUndo,
        clearIncomingSharedText,
        saveAlarm,
        toggleAlarmEnabled,
        deleteAlarmsWithUndo,
        triggerAlarmTestRing,
        snoozeRingingAlarm,
        dismissRingingAlarm,
        toggleBedsideWakeLock,
        startNewTimer,
        pauseOrResumeTimer,
        addOneMinuteToTimer,
        dismissOrDeleteTimer,
        saveTimerPreset,
        deleteTimerPreset,
        startOrStopStopwatch,
        recordStopwatchLap,
        resetStopwatch,
        addWorldCity,
        removeWorldCity,
        reorderWorldCities,
        openVoiceRecordingForContext,
        openQuickCameraForContext,
        openAudioPlayer,
        openPhotoViewer,
        saveVoiceNote,
        renameVoiceNote,
        deleteVoiceNoteWithUndo,
        savePhoto,
        updatePhotoCaption,
        deletePhotoWithUndo,
        addFeedback,
        toggleFeedbackStatus,
        deleteFeedback,
        reloadAllDataFromDatabase,
        copyMonthSetupToMonth,
        showToast,
        t,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
