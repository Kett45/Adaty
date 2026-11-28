import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Music,
  Play,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import {
  ALARM_EMOJIS,
  AlarmRuntimeExtended,
  formatAlarmRepeatSummary,
} from '../../core/alarmUtils';
import {
  BUILT_IN_BACKGROUNDS,
  getSoundDisplayName,
} from '../../core/clockUtils';
import {
  formatDigits,
  formatHHMMDisplay,
  getOrderedWeekdays,
} from '../../core/dateUtils';

export const AlarmEditorScreen: React.FC = () => {
  const {
    settings,
    habits,
    alarms,
    editingAlarmId,
    soundDraft,
    backgroundDraft,
    goBack,
    openSoundPicker,
    openBackgroundPicker,
    saveAlarm,
    deleteAlarmsWithUndo,
    triggerAlarmTestRing,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';

  const existingAlarm = useMemo(
    () => alarms.find((a) => a.id === editingAlarmId) || null,
    [alarms, editingAlarmId]
  );

  const initialParts = useMemo(() => {
    const raw = existingAlarm?.time || '07:00';
    const [h, m] = raw.split(':').map(Number);
    return {
      hour: Number.isFinite(h) ? Math.max(0, Math.min(23, h)) : 7,
      minute: Number.isFinite(m) ? Math.max(0, Math.min(59, m)) : 0,
    };
  }, [existingAlarm]);

  const [hour, setHour] = useState<number>(initialParts.hour);
  const [minute, setMinute] = useState<number>(initialParts.minute);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    () => existingAlarm?.daysOfWeek || []
  );
  const [label, setLabel] = useState<string>(existingAlarm?.label || '');
  const [emoji, setEmoji] = useState<string>(existingAlarm?.emoji || '⏰');
  const [habitId, setHabitId] = useState<string>(
    existingAlarm?.habitId || ''
  );
  const [snoozeMinutes, setSnoozeMinutes] = useState<number>(
    existingAlarm?.snoozeMinutes || 5
  );
  const [snoozeCount, setSnoozeCount] = useState<number>(
    existingAlarm?.snoozeCount || 3
  );
  const [vibration, setVibration] = useState<boolean>(
    existingAlarm ? existingAlarm.vibration : true
  );
  const [gradualVolume, setGradualVolume] = useState<boolean>(
    existingAlarm ? existingAlarm.gradualVolume : true
  );
  const [volume, setVolume] = useState<number>(
    existingAlarm?.volume ?? 85
  );
  const [skipNext, setSkipNext] = useState<boolean>(
    Boolean(existingAlarm?.skipNext)
  );

  const orderedWeekdays = useMemo(
    () => getOrderedWeekdays(settings.firstDayOfWeek, settings.language),
    [settings.firstDayOfWeek, settings.language]
  );

  const activeHabits = useMemo(
    () => habits.filter((h) => h.active),
    [habits]
  );

  const formattedTimeString = `${String(hour).padStart(2, '0')}:${String(
    minute
  ).padStart(2, '0')}`;

  const shiftHour = (delta: number) => {
    setHour((prev) => (prev + delta + 24) % 24);
  };

  const shiftMinute = (delta: number) => {
    setMinute((prev) => (prev + delta + 60) % 60);
  };

  const toggleDayOfWeek = (dayIdx: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx]
    );
  };

  const handleSave = async () => {
    const alarmObj: AlarmRuntimeExtended = {
      id:
        existingAlarm?.id ||
        `alarm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      time: formattedTimeString,
      daysOfWeek,
      label: label.trim(),
      emoji: emoji || '⏰',
      habitId: habitId || undefined,
      enabled: true,
      soundType: soundDraft.soundType || existingAlarm?.soundType || 'system',
      soundUri: soundDraft.soundUri || existingAlarm?.soundUri || 'gentle_chime',
      backgroundImageUri:
        backgroundDraft.backgroundImageUri ||
        existingAlarm?.backgroundImageUri ||
        'bg:golden_dawn',
      snoozeMinutes,
      snoozeCount,
      vibration,
      volume,
      gradualVolume,
      skipNext,
      snoozedUntilMs: undefined,
      currentSnoozeStep: 0,
    };

    await saveAlarm(alarmObj);
    showToast(t('savedToast'));
    goBack();
  };

  const handleDelete = async () => {
    if (!existingAlarm) return;
    await deleteAlarmsWithUndo([existingAlarm.id]);
    goBack();
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <DesignCard className="p-3.5 flex items-center justify-between gap-2">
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

        <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
          {existingAlarm
            ? t('alarmEditorEditTitle')
            : t('alarmEditorNewTitle')}
        </h1>

        <button
          type="button"
          onClick={handleSave}
          className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
        >
          <Check className="w-4 h-4 stroke-[2.5]" />
          <span>{t('saveBtn')}</span>
        </button>
      </DesignCard>

      {/* Time Wheel Picker Card */}
      <DesignCard className="p-4 space-y-3 text-center">
        <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
          {t('alarmTimeLabel')}
        </span>

        <div
          dir="ltr"
          className="flex items-center justify-center gap-3 py-1"
        >
          {/* Hours Wheel */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => shiftHour(1)}
              className="w-12 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
              aria-label="Increase hour"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <div className="w-20 h-16 rounded-2xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 flex items-center justify-center text-3xl font-extrabold tabular-nums shadow-md">
              {formatDigits(
                String(hour).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <button
              type="button"
              onClick={() => shiftHour(-1)}
              className="w-12 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
              aria-label="Decrease hour"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>

          <span className="text-3xl font-extrabold text-slate-400">:</span>

          {/* Minutes Wheel */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMinute(1)}
              className="w-12 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
              aria-label="Increase minute"
            >
              <ChevronUp className="w-5 h-5" />
            </button>
            <div className="w-20 h-16 rounded-2xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 flex items-center justify-center text-3xl font-extrabold tabular-nums shadow-md">
              {formatDigits(
                String(minute).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <button
              type="button"
              onClick={() => shiftMinute(-1)}
              className="w-12 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
              aria-label="Decrease minute"
            >
              <ChevronDown className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Direct Native Time Input & Formatted Preview */}
        <div className="flex items-center justify-center gap-2 pt-1">
          <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
            {formatHHMMDisplay(
              formattedTimeString,
              settings.language,
              settings.timeFormat,
              settings.numberStyle
            )}
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <input
            type="time"
            value={formattedTimeString}
            onChange={(e) => {
              const [hStr, mStr] = (e.target.value || '07:00').split(':');
              setHour(Number(hStr) || 0);
              setMinute(Number(mStr) || 0);
            }}
            className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
          />
        </div>
      </DesignCard>

      {/* Repeat Day Chips (Ordered by firstDayOfWeek setting) */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={t('alarmRepeatDaysLabel')}
          action={
            <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
              {formatAlarmRepeatSummary(
                daysOfWeek,
                settings.firstDayOfWeek,
                settings.language
              )}
            </span>
          }
        />

        {/* Quick Repeat Presets */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => setDaysOfWeek([])}
            className={`min-h-[36px] rounded-xl text-[11px] font-extrabold border transition ${
              daysOfWeek.length === 0
                ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t('alarmPresetOnce')}
          </button>
          <button
            type="button"
            onClick={() => setDaysOfWeek([0, 1, 2, 3, 4, 5, 6])}
            className={`min-h-[36px] rounded-xl text-[11px] font-extrabold border transition ${
              daysOfWeek.length === 7
                ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {t('alarmPresetDaily')}
          </button>
          <button
            type="button"
            onClick={() =>
              setDaysOfWeek(isAr ? [0, 1, 2, 3, 4] : [1, 2, 3, 4, 5])
            }
            className="min-h-[36px] rounded-xl text-[11px] font-extrabold border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          >
            {t('alarmPresetWorkdays')}
          </button>
          <button
            type="button"
            onClick={() => setDaysOfWeek(isAr ? [5, 6] : [6, 0])}
            className="min-h-[36px] rounded-xl text-[11px] font-extrabold border bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          >
            {t('alarmPresetWeekend')}
          </button>
        </div>

        {/* 7 Weekday Buttons */}
        <div className="grid grid-cols-7 gap-1.5">
          {orderedWeekdays.map((wd) => {
            const active = daysOfWeek.includes(wd.index);
            return (
              <button
                key={wd.index}
                type="button"
                onClick={() => toggleDayOfWeek(wd.index)}
                className={`min-h-[46px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                  active
                    ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950 font-extrabold shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold'
                }`}
              >
                <span className="text-[11px] truncate">{wd.short}</span>
              </button>
            );
          })}
        </div>
      </DesignCard>

      {/* Label, Emoji Picker & Optional Link to Habit */}
      <DesignCard className="space-y-3">
        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
            {t('alarmLabelField')}
          </label>
          <input
            type="text"
            dir="auto"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t('alarmLabelPlaceholder')}
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
            {t('alarmEmojiLabel')}
          </label>
          <div className="grid grid-cols-6 gap-1.5">
            {ALARM_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`min-h-[42px] rounded-xl border text-lg flex items-center justify-center transition active:scale-95 ${
                  emoji === em
                    ? 'bg-amber-500/20 border-amber-500 ring-1 ring-amber-500'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        {/* Link to Habit Selector */}
        <div className="space-y-1.5 pt-1">
          <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
            {t('alarmLinkHabitLabel')}
          </label>
          <select
            value={habitId}
            onChange={(e) => setHabitId(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold"
          >
            <option value="">{t('alarmNoHabitLink')}</option>
            {activeHabits.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>
      </DesignCard>

      {/* Snooze, Vibration, Gradual Volume, Volume Level & Skip Next Ring */}
      <DesignCard className="space-y-3">
        {/* Snooze Minutes */}
        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
            {t('alarmSnoozeMinutesLabel')}
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[5, 10, 15, 30].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setSnoozeMinutes(mins)}
                className={`min-h-[40px] rounded-xl border text-xs font-extrabold tabular-nums transition ${
                  snoozeMinutes === mins
                    ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {formatDigits(
                  mins,
                  settings.language,
                  settings.numberStyle
                )}{' '}
                {isAr ? 'د' : 'Min'}
              </button>
            ))}
          </div>
        </div>

        {/* Snooze Max Count */}
        <div className="space-y-1.5">
          <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
            {t('alarmSnoozeCountLabel')}
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 5].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setSnoozeCount(cnt)}
                className={`min-h-[40px] rounded-xl border text-xs font-extrabold tabular-nums transition ${
                  snoozeCount === cnt
                    ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {formatDigits(cnt, settings.language, settings.numberStyle)}×
              </button>
            ))}
          </div>
        </div>

        <AdatySwitchRow
          label={t('alarmVibrationSwitch')}
          checked={vibration}
          onChange={setVibration}
        />

        <AdatySwitchRow
          label={t('alarmGradualVolumeSwitch')}
          checked={gradualVolume}
          onChange={setGradualVolume}
        />

        {/* Volume Slider */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <Volume2 className="w-4 h-4 text-amber-500" />
              <span>{t('alarmVolumeLabel')}</span>
            </span>
            <span className="text-amber-600 dark:text-amber-400 tabular-nums">
              {formatDigits(
                `${volume}%`,
                settings.language,
                settings.numberStyle
              )}
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>

        <AdatySwitchRow
          label={t('alarmSkipNextSwitch')}
          checked={skipNext}
          onChange={setSkipNext}
        />
      </DesignCard>

      {/* Links to Sound Picker & Background Picker (Phase 6 screens with current selections) */}
      <DesignCard className="grid grid-cols-2 gap-2 p-3">
        <button
          type="button"
          onClick={() =>
            openSoundPicker(
              'alarm',
              soundDraft.soundType,
              soundDraft.soundUri
            )
          }
          className="min-h-[54px] px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 flex flex-col items-start justify-center gap-0.5 text-start transition"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <Music className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">{t('screenSoundPicker')}</span>
          </span>
          <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate max-w-full">
            {getSoundDisplayName(
              soundDraft.soundType,
              soundDraft.soundUri,
              settings.language
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            openBackgroundPicker('alarm', backgroundDraft.backgroundImageUri)
          }
          className="min-h-[54px] px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 flex flex-col items-start justify-center gap-0.5 text-start transition"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
            <ImageIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">{t('screenBackgroundPicker')}</span>
          </span>
          <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate max-w-full">
            {backgroundDraft.backgroundImageUri?.startsWith('data:image')
              ? isAr
                ? 'صورة مخصصة من معرضي 🖼️'
                : 'Eigenes Galeriebild 🖼️'
              : (() => {
                  const found =
                    BUILT_IN_BACKGROUNDS.find(
                      (b) => b.id === backgroundDraft.backgroundImageUri
                    ) || BUILT_IN_BACKGROUNDS[0];
                  return isAr ? found.nameAr : found.nameDe;
                })()}
          </span>
        </button>
      </DesignCard>

      {/* Bottom Actions: Save, Test Ring, Delete */}
      <div className="space-y-2">
        <PrimaryButton onClick={handleSave} className="w-full">
          <Bell className="w-4 h-4" />
          <span>{t('saveBtn')}</span>
        </PrimaryButton>

        {existingAlarm && (
          <div className="grid grid-cols-2 gap-2">
            <SecondaryButton
              onClick={() => triggerAlarmTestRing(existingAlarm.id)}
              className="w-full"
            >
              <Play className="w-4 h-4 text-amber-500" />
              <span>{t('alarmTestRingBtn')}</span>
            </SecondaryButton>

            <button
              type="button"
              onClick={handleDelete}
              className="min-h-[48px] px-4 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-extrabold flex items-center justify-center gap-2 active:scale-95 transition"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t('deleteBtn')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
