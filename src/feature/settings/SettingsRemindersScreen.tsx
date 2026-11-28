import React, { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellRing,
  Check,
  Clock,
  Layers,
  Moon,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SecondaryButton,
  SectionHeader,
  SegmentedButtons,
} from '../../core/DesignSystem';
import { formatDigits, toISODate } from '../../core/dateUtils';
import {
  calculateDayScore,
  isHabitEntryCompleted,
  isHabitScheduledForDate,
  isTimeBoundWindowExpired,
} from '../../core/habitUtils';
import { DayEntry, Habit } from '../../data/models';

interface SmartReminderDecision {
  habit: Habit;
  timing: Habit['timing'];
  status:
    | 'scheduled'
    | 'due_now'
    | 'missed_window'
    | 'snoozed'
    | 'skipped'
    | 'suppressed_by_sleep'
    | 'suppressed_by_limit';
  reminderTime: string;
  finalEveningTime?: string;
  slotEndTime?: string;
  reasonAr: string;
  reasonDe: string;
}

interface ReminderDayActionStore {
  dateKey: string;
  snoozedUntilByHabitId: Record<string, string>; // HH:MM
  skippedHabitIds: string[];
}

const REMINDER_ACTION_STORAGE_KEY = 'adaty_smart_reminders_state_v10';

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

function minutesToHHMM(totalMin: number): string {
  const normalized = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function isInsideSleepWindow(
  timeHHMM: string,
  sleepStartHHMM: string,
  sleepEndHHMM: string
): boolean {
  const t = parseTimeToMinutes(timeHHMM);
  const start = parseTimeToMinutes(sleepStartHHMM);
  const end = parseTimeToMinutes(sleepEndHHMM);
  if (start <= end) {
    return t >= start && t < end;
  }
  return t >= start || t < end;
}

export const SettingsRemindersScreen: React.FC = () => {
  const {
    settings,
    updateSettings,
    habits,
    dayEntries,
    slots,
    toggleCheckHabit,
    setNumberHabitValue,
    setSelectedDate,
    navigate,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const numStyle = settings.numberStyle;
  const todayIso = toISODate(new Date());

  const fmtNum = (val: number | string) =>
    formatDigits(val, settings.language, numStyle);

  const [sleepStart, setSleepStart] = useState(
    settings.defaultSleepTime || '23:00'
  );
  const [sleepEnd, setSleepEnd] = useState(
    settings.defaultWakeTime || '06:30'
  );
  const [nightlySummaryTime, setNightlySummaryTime] = useState('21:30');

  const [actionStore, setActionStore] = useState<ReminderDayActionStore>(() => {
    try {
      const raw = localStorage.getItem(REMINDER_ACTION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ReminderDayActionStore;
        if (parsed.dateKey === todayIso) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return {
      dateKey: todayIso,
      snoozedUntilByHabitId: {},
      skippedHabitIds: [],
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        REMINDER_ACTION_STORAGE_KEY,
        JSON.stringify(actionStore)
      );
    } catch {
      // ignore
    }
  }, [actionStore]);

  const now = useMemo(() => new Date(), []);
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const currentMinutes = parseTimeToMinutes(currentHHMM);

  const todayEntryMap = useMemo(() => {
    const map: Record<string, DayEntry> = {};
    for (const e of dayEntries) {
      if (e.date === todayIso) {
        map[e.habitId] = e;
      }
    }
    return map;
  }, [dayEntries, todayIso]);

  const smartEvaluation = useMemo(() => {
    const activeHabits = habits
      .filter(
        (h) =>
          h.active &&
          isHabitScheduledForDate(h, todayIso, todayEntryMap[h.id])
      )
      .sort((a, b) => a.order - b.order);

    const completedToday: Habit[] = [];
    const decisions: SmartReminderDecision[] = [];
    let activeAllocatedCount = 0;
    const maxLimit = settings.remindersPerDayLimit || 3;

    const finalEveningHHMM = minutesToHHMM(
      parseTimeToMinutes(sleepStart) - 60
    );

    for (const habit of activeHabits) {
      const entry = todayEntryMap[habit.id];
      const isDone = isHabitEntryCompleted(habit, entry);

      // Rule 1: Never remind if already completed today
      if (isDone) {
        completedToday.push(habit);
        continue;
      }

      if (!habit.remindIfNotDone) {
        continue;
      }

      const linkedSlot = slots.find((s) => s.id === habit.slotId);
      const timing: Habit['timing'] = habit.timing || 'flexible';

      // User interactive action overrides
      if (actionStore.skippedHabitIds.includes(habit.id)) {
        decisions.push({
          habit,
          timing,
          status: 'skipped',
          reminderTime: habit.reminderTime || '18:00',
          reasonAr: 'تم تخطي التذكير لهذا اليوم بناءً على اختيارك',
          reasonDe: 'Für heute übersprungen',
        });
        continue;
      }

      const snoozedTo = actionStore.snoozedUntilByHabitId[habit.id];
      if (snoozedTo) {
        decisions.push({
          habit,
          timing,
          status: 'snoozed',
          reminderTime: snoozedTo,
          reasonAr: `مؤجل لمدة ساعة (تذكير قادم الساعة ${snoozedTo})`,
          reasonDe: `Um 1 Stunde verschoben (Erinnerung um ${snoozedTo})`,
        });
        continue;
      }

      if (timing === 'timeBound') {
        const { expired, windowEndTime } = isTimeBoundWindowExpired(
          habit,
          slots,
          todayIso,
          now
        );
        const slotEndMinutes = parseTimeToMinutes(windowEndTime);
        const triggerMinutes = Math.max(0, slotEndMinutes - 15);
        const triggerHHMM = minutesToHHMM(triggerMinutes);

        if (expired) {
          decisions.push({
            habit,
            timing,
            status: 'missed_window',
            reminderTime: triggerHHMM,
            slotEndTime: windowEndTime,
            reasonAr: `انتهى وقت الفترة (${windowEndTime}) — مسجلة كفائتة بدون إلحاح`,
            reasonDe: `Zeitfenster (${windowEndTime}) abgelaufen — als verpasst markiert ohne Nachhaken`,
          });
          continue;
        }

        if (isInsideSleepWindow(triggerHHMM, sleepStart, sleepEnd)) {
          decisions.push({
            habit,
            timing,
            status: 'suppressed_by_sleep',
            reminderTime: triggerHHMM,
            slotEndTime: windowEndTime,
            reasonAr: 'تم كتم التذكير لأنه يقع داخل ساعات النوم',
            reasonDe: 'Während der Schlafenszeit stummgeschaltet',
          });
          continue;
        }

        if (activeAllocatedCount >= maxLimit) {
          decisions.push({
            habit,
            timing,
            status: 'suppressed_by_limit',
            reminderTime: triggerHHMM,
            slotEndTime: windowEndTime,
            reasonAr: `تم الإيقاف لبلوغ الحد الأقصى اليومي (${maxLimit} تذكيرات)`,
            reasonDe: `Tageslimit (${maxLimit} Erinnerungen) erreicht`,
          });
          continue;
        }

        activeAllocatedCount += 1;
        decisions.push({
          habit,
          timing,
          status: currentMinutes >= triggerMinutes ? 'due_now' : 'scheduled',
          reminderTime: triggerHHMM,
          slotEndTime: windowEndTime,
          reasonAr: `تذكير قبل انتهاء الفترة (${windowEndTime}) بـ ١٥ دقيقة`,
          reasonDe: `Erinnerung 15 Min. vor Ende des Zeitfensters (${windowEndTime})`,
        });
      } else {
        const preferredTime =
          habit.reminderTime || linkedSlot?.time || '18:00';

        if (isInsideSleepWindow(preferredTime, sleepStart, sleepEnd)) {
          decisions.push({
            habit,
            timing,
            status: 'suppressed_by_sleep',
            reminderTime: preferredTime,
            finalEveningTime: finalEveningHHMM,
            reasonAr: 'تم نقل التذكير خارج ساعات النوم المحددة',
            reasonDe: 'Außerhalb der Schlafenszeit verschoben',
          });
          continue;
        }

        if (activeAllocatedCount >= maxLimit) {
          decisions.push({
            habit,
            timing,
            status: 'suppressed_by_limit',
            reminderTime: preferredTime,
            finalEveningTime: finalEveningHHMM,
            reasonAr: `تم الإيقاف لبلوغ الحد الأقصى اليومي (${maxLimit} تذكيرات)`,
            reasonDe: `Tageslimit (${maxLimit} Erinnerungen) erreicht`,
          });
          continue;
        }

        activeAllocatedCount += 1;
        const prefMin = parseTimeToMinutes(preferredTime);
        decisions.push({
          habit,
          timing,
          status: currentMinutes >= prefMin ? 'due_now' : 'scheduled',
          reminderTime: preferredTime,
          finalEveningTime: finalEveningHHMM,
          reasonAr: `تذكير لطيف الساعة ${preferredTime} + تذكير أخير قبل النوم (${finalEveningHHMM})`,
          reasonDe: `Sanfte Erinnerung um ${preferredTime} + letzte Erinnerung vor dem Schlafen (${finalEveningHHMM})`,
        });
      }
    }

    return {
      completedToday,
      decisions,
      activeReminders: decisions.filter(
        (d) =>
          d.status === 'due_now' ||
          d.status === 'scheduled' ||
          d.status === 'snoozed'
      ),
    };
  }, [
    habits,
    todayEntryMap,
    slots,
    todayIso,
    settings.remindersPerDayLimit,
    sleepStart,
    sleepEnd,
    currentMinutes,
    actionStore,
    now,
  ]);

  const todayScore = useMemo(() => {
    const base = calculateDayScore(habits, todayEntryMap, todayIso);
    const score2To18 =
      base.scheduledCount === 0
        ? 2
        : Math.max(
            2,
            Math.min(18, Math.round(2 + (base.percent / 100) * 16))
          );
    return {
      ...base,
      score2To18,
    };
  }, [habits, todayEntryMap, todayIso]);

  // Action button 1: Mark Done right from reminder
  const handleQuickDone = async (habit: Habit) => {
    if (habit.type === 'check') {
      await toggleCheckHabit(todayIso, habit.id);
    } else {
      await setNumberHabitValue(todayIso, habit.id, habit.targetValue || 1);
    }
    showToast(
      isAr
        ? `تم تسجيل "${habit.name}" كمكتملة اليوم ✨`
        : `"${habit.name}" als erledigt markiert ✨`
    );
  };

  // Action button 2: Snooze 1 hour
  const handleSnoozeOneHour = (habit: Habit) => {
    const snoozedHHMM = minutesToHHMM(currentMinutes + 60);
    setActionStore((prev) => ({
      ...prev,
      dateKey: todayIso,
      snoozedUntilByHabitId: {
        ...prev.snoozedUntilByHabitId,
        [habit.id]: snoozedHHMM,
      },
    }));
    showToast(
      isAr
        ? `سيتم تذكيرك بعادة "${habit.name}" بعد ساعة (${snoozedHHMM})`
        : `Erinnerung für "${habit.name}" in 1 Stunde (${snoozedHHMM})`
    );
  };

  // Action button 3: Skip Today
  const handleSkipToday = (habit: Habit) => {
    setActionStore((prev) => ({
      ...prev,
      dateKey: todayIso,
      skippedHabitIds: Array.from(new Set([...prev.skippedHabitIds, habit.id])),
    }));
    showToast(
      isAr
        ? `تم تخطي تذكير "${habit.name}" لبقية اليوم`
        : `Erinnerung für "${habit.name}" heute übersprungen`
    );
  };

  const handleResetTodayReminderActions = () => {
    setActionStore({
      dateKey: todayIso,
      snoozedUntilByHabitId: {},
      skippedHabitIds: [],
    });
    showToast(
      isAr
        ? 'تمت إعادة تفعيل جميع تذكيرات اليوم'
        : 'Alle heutigen Erinnerungen zurückgesetzt'
    );
  };

  const handleTestBrowserNotification = async () => {
    const pendingCount = smartEvaluation.activeReminders.length;
    const title = isAr ? 'عاداتي — تذكير ذكي هادئ' : 'Adaty — Smarte Erinnerung';
    const body =
      pendingCount > 0
        ? isAr
          ? `فاضل ${fmtNum(pendingCount)} عادات اليوم لإكمال ورقتك بنجاح!`
          : `Noch ${pendingCount} offene Gewohnheiten für heute!`
        : isAr
          ? `أحسنت! نتيجة يومك الآن ${fmtNum(todayScore.score2To18)} / ١٨`
          : `Super! Dein Tageswert liegt bei ${todayScore.score2To18} / 18`;

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (Notification.permission === 'default') {
          await Notification.requestPermission();
        }
        if (Notification.permission === 'granted') {
          new Notification(title, { body });
          showToast(
            isAr ? 'تم إرسال إشعار تجريبي' : 'Test-Benachrichtigung gesendet'
          );
          return;
        }
      } catch {
        // Fallback to toast
      }
    }
    showToast(`${title}: ${body}`);
  };

  const handleOpenTodayScreen = () => {
    setSelectedDate(todayIso);
    navigate('day');
  };

  return (
    <div className="space-y-4 pb-8">
      <ScreenTopHeader
        title={t('screenSettingsReminders')}
        subtitle={
          isAr
            ? 'تذكيرات ذكية تحترم نومك وتفرق بين العادة المرنة والمرتبطة بوقت'
            : 'Smarte Erinnerungen mit Schlafschutz & Zeitfenster-Logik'
        }
      />

      {/* Master Switches */}
      <DesignCard className="space-y-3">
        <AdatySwitchRow
          checked={settings.globalRemindersEnabled}
          onChange={(val) => updateSettings({ globalRemindersEnabled: val })}
          label={
            isAr
              ? 'تفعيل التذكيرات الذكية للعادات'
              : 'Smarte Erinnerungen aktivieren'
          }
        />
        <AdatySwitchRow
          checked={settings.groupedReminders}
          onChange={(val) => updateSettings({ groupedReminders: val })}
          label={
            isAr
              ? 'تجميع العادات المتبقية في إشعار واحد ("فاضل X عادات اليوم")'
              : 'Offene Gewohnheiten in einer Benachrichtigung bündeln'
          }
        />
        <AdatySwitchRow
          checked={settings.nightlySummaryEnabled}
          onChange={(val) => updateSettings({ nightlySummaryEnabled: val })}
          label={
            isAr
              ? 'إشعار الملخص الليلي لنتيجة اليوم'
              : 'Abendliche Tageszusammenfassung'
          }
        />
      </DesignCard>

      {/* Daily Cap & Sleep Protection */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={
            isAr
              ? 'الحد الأقصى اليومي وحماية وقت النوم'
              : 'Tageslimit & Schlafenszeit-Schutz'
          }
          subtitle={
            isAr
              ? 'لا يتم إرسال أي إشعار أثناء ساعات نومك أو لعادة أنجزتها بالفعل'
              : 'Keine Benachrichtigungen während des Schlafens oder für erledigte Gewohnheiten'
          }
        />

        <SegmentedButtons
          value={String(settings.remindersPerDayLimit)}
          onChange={(val) =>
            updateSettings({ remindersPerDayLimit: Number(val) })
          }
          options={[
            { value: '1', label: isAr ? '١ يومياً' : '1 / Tag' },
            { value: '3', label: isAr ? '٣ يومياً (افتراضي)' : '3 / Tag' },
            { value: '5', label: isAr ? '٥ يومياً' : '5 / Tag' },
          ]}
        />

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <label className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 block">
            <span className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
              <Moon className="w-3.5 h-3.5 text-indigo-400" />
              {isAr ? 'بداية النوم (صامت):' : 'Schlafbeginn:'}
            </span>
            <input
              type="time"
              value={sleepStart}
              onChange={(e) => {
                setSleepStart(e.target.value);
                updateSettings({ defaultSleepTime: e.target.value });
              }}
              className="w-full bg-transparent text-sm font-bold text-slate-100 focus:outline-none"
            />
          </label>
          <label className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 block">
            <span className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              {isAr ? 'نهاية النوم (استيقاظ):' : 'Aufwachzeit:'}
            </span>
            <input
              type="time"
              value={sleepEnd}
              onChange={(e) => {
                setSleepEnd(e.target.value);
                updateSettings({ defaultWakeTime: e.target.value });
              }}
              className="w-full bg-transparent text-sm font-bold text-slate-100 focus:outline-none"
            />
          </label>
        </div>
      </DesignCard>

      {/* Grouped Notification Banner (when groupedReminders is ON) */}
      {settings.globalRemindersEnabled &&
        settings.groupedReminders &&
        smartEvaluation.activeReminders.length > 0 && (
          <DesignCard className="border-amber-500/40 bg-gradient-to-br from-amber-950/40 via-slate-900 to-slate-900 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-amber-300">
                    {isAr
                      ? 'الإشعار المجمّع الهادئ لليوم'
                      : 'Gebündelte Tages-Erinnerung'}
                  </div>
                  <div className="text-sm font-bold text-slate-100">
                    {isAr
                      ? `فاضل ${fmtNum(
                          smartEvaluation.activeReminders.length
                        )} عادات اليوم لم تكتمل بعد`
                      : `Noch ${smartEvaluation.activeReminders.length} Gewohnheiten für heute offen`}
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {smartEvaluation.activeReminders
                .map((item) => item.habit.name)
                .join(' • ')}
            </p>
          </DesignCard>
        )}

      {/* Smart Habit Reminders Live Queue with Interactive Action Buttons */}
      <DesignCard className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <SectionHeader
            title={
              isAr
                ? 'جدول التذكيرات الذكية لليوم'
                : 'Heutiger Smart-Erinnerungsplan'
            }
            subtitle={
              isAr
                ? 'أزرار سريعة من التذكير مباشرة: تم الإنجاز / ذكرني بعد ساعة / تخطي اليوم'
                : 'Direktaktionen: Erledigt / In 1 Std. erinnern / Heute überspringen'
            }
          />
        </div>

        {!settings.globalRemindersEnabled ? (
          <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 text-center text-xs text-slate-400">
            {isAr
              ? 'التذكيرات الذكية متوقفة حالياً. قم بتفعيل المفتاح بالأعلى لتشغيلها.'
              : 'Smarte Erinnerungen sind derzeit deaktiviert.'}
          </div>
        ) : smartEvaluation.decisions.length === 0 ? (
          <div className="rounded-xl bg-emerald-950/30 border border-emerald-500/30 p-4 text-center space-y-1">
            <div className="text-sm font-bold text-emerald-300">
              {isAr
                ? 'أحسنت! لا توجد عادات متبقية تحتاج لتذكير اليوم 🎉'
                : 'Super! Keine offenen Erinnerungen für heute 🎉'}
            </div>
            <div className="text-xs text-slate-400">
              {isAr
                ? `أنجزت ${fmtNum(
                    smartEvaluation.completedToday.length
                  )} عادات حتى الآن — لا نزعجك أبداً بعد الإنجاز.`
                : `${smartEvaluation.completedToday.length} Gewohnheiten bereits erledigt.`}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {smartEvaluation.decisions.map((item) => {
              const isTimeBound = item.timing === 'timeBound';
              const isMissed = item.status === 'missed_window';
              const isSkipped = item.status === 'skipped';
              const isSuppressed =
                item.status === 'suppressed_by_sleep' ||
                item.status === 'suppressed_by_limit';

              return (
                <div
                  key={item.habit.id}
                  className={`rounded-2xl border p-3 space-y-2.5 transition-all ${
                    isMissed
                      ? 'bg-rose-950/25 border-rose-500/30'
                      : isSkipped || isSuppressed
                        ? 'bg-slate-950/50 border-slate-800/70 opacity-75'
                        : 'bg-slate-950/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold text-slate-100 truncate">
                          {item.habit.name}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            isTimeBound
                              ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                          }`}
                        >
                          {isTimeBound
                            ? isAr
                              ? 'مرتبطة بوقت محدد'
                              : 'Zeitgebunden'
                            : isAr
                              ? 'مرنة طوال اليوم'
                              : 'Flexibel'}
                        </span>
                        {isMissed && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            {isAr ? 'فائتة' : 'Verpasst'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {isAr ? item.reasonAr : item.reasonDe}
                      </p>
                    </div>

                    <div className="text-xs font-extrabold text-amber-400 shrink-0 flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{item.reminderTime}</span>
                    </div>
                  </div>

                  {/* Interactive Notification Action Buttons */}
                  {!isMissed && !isSkipped && (
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleQuickDone(item.habit)}
                        className="min-h-[44px] rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold px-2 py-1.5 flex items-center justify-center gap-1 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'تم الإنجاز' : 'Erledigt'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSnoozeOneHour(item.habit)}
                        className="min-h-[44px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-200 text-[11px] font-bold px-2 py-1.5 flex items-center justify-center gap-1 transition-colors"
                      >
                        <AlarmClock className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'ذكرني بعد ساعة' : 'In 1 Std.'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSkipToday(item.habit)}
                        className="min-h-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold px-2 py-1.5 flex items-center justify-center gap-1 transition-colors"
                      >
                        <SkipForward className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'تخطي اليوم' : 'Überspringen'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {(actionStore.skippedHabitIds.length > 0 ||
              Object.keys(actionStore.snoozedUntilByHabitId).length > 0) && (
              <SecondaryButton onClick={handleResetTodayReminderActions}>
                <span>
                  {isAr
                    ? 'إعادة إظهار التذكيرات المؤجلة أو المتخطاة اليوم'
                    : 'Übersprungene Erinnerungen für heute zurücksetzen'}
                </span>
              </SecondaryButton>
            )}
          </div>
        )}
      </DesignCard>

      {/* Nightly Summary Notification Preview & Settings */}
      <DesignCard className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <SectionHeader
            title={
              isAr
                ? 'إشعار الملخص الليلي لنتيجة اليوم'
                : 'Abendliche Tageszusammenfassung'
            }
            subtitle={
              isAr
                ? 'يعرض درجتك على الورقة (من ١٨) والعادات المكتملة قبل النوم'
                : 'Zeigt deinen Tageswert (von 18) und erledigte Gewohnheiten'
            }
          />
          <input
            type="time"
            value={nightlySummaryTime}
            onChange={(e) => setNightlySummaryTime(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-800 px-2.5 py-1.5 text-xs font-bold text-amber-400"
          />
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950/30 border border-amber-500/30 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-300">
                {isAr
                  ? `ملخص المساء (${nightlySummaryTime})`
                  : `Abend-Zusammenfassung (${nightlySummaryTime})`}
              </span>
            </div>
            <span className="text-xs font-extrabold text-emerald-400">
              {fmtNum(todayScore.score2To18)} / {fmtNum(18)}
            </span>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed">
            {isAr
              ? `أنجزت اليوم ${fmtNum(
                  todayScore.completedCount
                )} من أصل ${fmtNum(
                  todayScore.scheduledCount
                )} عادات مجدولة (${fmtNum(
                  todayScore.percent
                )}%). هل تود تسجيل ملاحظة صوتية أو كتابية سريعة قبل النوم؟`
              : `Heute ${todayScore.completedCount} von ${todayScore.scheduledCount} Gewohnheiten erledigt (${todayScore.percent}%). Möchtest du noch eine kurze Tagesnotiz hinzufügen?`}
          </p>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <PrimaryButton onClick={handleTestBrowserNotification}>
              <Bell className="w-4 h-4" />
              <span>{isAr ? 'تجربة الإشعار الآن' : 'Jetzt testen'}</span>
            </PrimaryButton>
            <SecondaryButton onClick={handleOpenTodayScreen}>
              <Sparkles className="w-4 h-4" />
              <span>{isAr ? 'فتح صفحة اليوم' : 'Heutigen Tag öffnen'}</span>
            </SecondaryButton>
          </div>
        </div>
      </DesignCard>

      {/* Helpful Smart Rules Explanation Card */}
      <DesignCard className="space-y-2 text-xs text-slate-400">
        <div className="flex items-center gap-2 text-slate-200 font-bold">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            {isAr
              ? 'كيف يعمل محرك التذكيرات الذكية؟'
              : 'Wie funktionieren die smarten Erinnerungen?'}
          </span>
        </div>
        <ul className="list-disc list-inside space-y-1 leading-relaxed">
          <li>
            {isAr
              ? 'العادة المرنة: تذكير واحد لطيف في وقتها المفضل، وتذكير أخير قبل النوم بساعة إن لم تكتمل.'
              : 'Flexible Gewohnheit: Sanfte Erinnerung zur Wunschzeit + letzte Erinnerung 1 Stunde vor dem Schlafen.'}
          </li>
          <li>
            {isAr
              ? 'العادة المرتبطة بوقت: تذكير قبل انتهاء الفترة بـ ١٥ دقيقة، وبعد انتهاء الفترة تُسجل "فائتة" بدون إزعاج.'
              : 'Zeitgebundene Gewohnheit: Erinnerung 15 Min. vor Fensterende, danach als verpasst markiert ohne Nachhaken.'}
          </li>
          <li>
            {isAr
              ? 'لا يتم إرسال أي تذكير لعادة تم إنجازها بالفعل أو أثناء ساعات نومك.'
              : 'Keine Erinnerungen für bereits erledigte Gewohnheiten oder während der Schlafenszeit.'}
          </li>
        </ul>
      </DesignCard>
    </div>
  );
};
