import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Bell,
  Check,
  Clock,
  Sparkles,
  Trash2,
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
import { getMonthEdgesISO } from '../../core/dateUtils';
import { HABIT_COLORS, HABIT_ICONS } from '../../core/habitUtils';
import { Habit } from '../../data/models';
import { HabitIconBadge } from './HabitIconBadge';

export const HabitEditorScreen: React.FC = () => {
  const {
    settings,
    slots,
    habits,
    selectedDate,
    editingHabitId,
    defaultSlotIdForNewHabit,
    saveHabit,
    archiveHabit,
    deleteHabit,
    goBack,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';

  const existingHabit = useMemo(
    () => habits.find((h) => h.id === editingHabitId) || null,
    [habits, editingHabitId]
  );

  const initialSlotId =
    existingHabit?.slotId ||
    defaultSlotIdForNewHabit ||
    slots[0]?.id ||
    'slot_morning';

  const [name, setName] = useState<string>(existingHabit?.name || '');
  const [type, setType] = useState<'check' | 'number'>(
    existingHabit?.type || 'check'
  );
  const [icon, setIcon] = useState<string>(existingHabit?.icon || 'flame');
  const [color, setColor] = useState<string>(existingHabit?.color || 'amber');
  const [slotId, setSlotId] = useState<string>(initialSlotId);
  const [targetValue, setTargetValue] = useState<string>(
    existingHabit?.targetValue ? String(existingHabit.targetValue) : ''
  );
  const [presetsText, setPresetsText] = useState<string>(
    existingHabit?.numberPresets && existingHabit.numberPresets.length > 0
      ? existingHabit.numberPresets.join(', ')
      : '5, 10, 15, 20, 30'
  );
  const [scope, setScope] = useState<'dayOnly' | 'fromDate' | 'allMonth'>(
    existingHabit?.scope || 'fromDate'
  );
  const [timing, setTiming] = useState<'flexible' | 'timeBound'>(
    existingHabit?.timing || 'flexible'
  );
  const [remindIfNotDone, setRemindIfNotDone] = useState<boolean>(
    existingHabit ? existingHabit.remindIfNotDone : true
  );

  // Default reminder time: evening (21:00) for flexible, or 30m before slot window ends for time-bound
  const computeDefaultReminderTime = (
    chosenTiming: 'flexible' | 'timeBound',
    chosenSlotId: string
  ): string => {
    if (chosenTiming === 'flexible') return '21:00';
    const ordered = [...slots].sort((a, b) => a.order - b.order);
    const idx = ordered.findIndex((s) => s.id === chosenSlotId);
    const nextSlot = idx >= 0 && idx + 1 < ordered.length ? ordered[idx + 1] : null;
    if (!nextSlot) return '22:00';
    const [h, m] = nextSlot.time.split(':').map(Number);
    const totalMins = Math.max(0, (h || 12) * 60 + (m || 0) - 30);
    const rh = String(Math.floor(totalMins / 60)).padStart(2, '0');
    const rm = String(totalMins % 60).padStart(2, '0');
    return `${rh}:${rm}`;
  };

  const [reminderTime, setReminderTime] = useState<string>(
    existingHabit?.reminderTime ||
      computeDefaultReminderTime(
        existingHabit?.timing || 'flexible',
        initialSlotId
      )
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);

  const handleTimingChange = (nextTiming: 'flexible' | 'timeBound') => {
    setTiming(nextTiming);
    setReminderTime(computeDefaultReminderTime(nextTiming, slotId));
  };

  const handleSlotChange = (nextSlotId: string) => {
    setSlotId(nextSlotId);
    if (timing === 'timeBound') {
      setReminderTime(computeDefaultReminderTime('timeBound', nextSlotId));
    }
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg(t('habitNameError'));
      return;
    }

    const parsedPresets = presetsText
      .split(/[,،\s]+/)
      .map((s) =>
        Number(
          s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        )
      )
      .filter((n) => !Number.isNaN(n) && n > 0);

    const parsedTarget = Number(
      targetValue.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    );

    const anchorDate = existingHabit?.startDate || selectedDate;
    const { startOfMonth, endOfMonth } = getMonthEdgesISO(selectedDate);

    let startDate = anchorDate;
    let endDate: string | undefined = undefined;

    if (scope === 'dayOnly') {
      startDate = selectedDate;
      endDate = selectedDate;
    } else if (scope === 'fromDate') {
      startDate = existingHabit ? existingHabit.startDate : selectedDate;
      endDate = undefined;
    } else if (scope === 'allMonth') {
      startDate = startOfMonth;
      endDate = endOfMonth;
    }

    const slotHabitsCount = habits.filter((h) => h.slotId === slotId).length;

    const habitToSave: Habit = {
      id: existingHabit?.id || `habit_${Date.now()}`,
      name: trimmedName,
      type,
      icon,
      color,
      slotId,
      order: existingHabit ? existingHabit.order : slotHabitsCount,
      active: existingHabit ? existingHabit.active : true,
      createdAt: existingHabit?.createdAt || new Date().toISOString(),
      targetValue:
        type === 'number' && !Number.isNaN(parsedTarget) && parsedTarget > 0
          ? parsedTarget
          : undefined,
      numberPresets:
        parsedPresets.length > 0 ? parsedPresets : [5, 10, 15, 20, 30],
      scope,
      startDate,
      endDate,
      timing,
      remindIfNotDone,
      reminderTime,
    };

    await saveHabit(habitToSave);
    showToast(t('savedToast'));
    goBack();
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenHabitEditor')}
        subtitle={t('smallPhoneVerified')}
      />

      {/* Block 1: Habit Name & Live Preview */}
      <DesignCard className="space-y-3">
        <div className="flex items-center gap-3">
          <HabitIconBadge icon={icon} color={color} />
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              {t('habitNameLabel')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={t('habitNamePlaceholder')}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl">
            {errorMsg}
          </p>
        )}
      </DesignCard>

      {/* Block 2: Habit Type (Check vs Number) & Number Presets */}
      <DesignCard className="space-y-3">
        <SectionHeader title={t('habitTypeLabel')} />
        <SegmentedButtons
          value={type}
          onChange={(v) => setType(v as 'check' | 'number')}
          options={[
            { value: 'check', label: t('habitTypeCheck') },
            { value: 'number', label: t('habitTypeNumber') },
          ]}
        />

        {type === 'number' && (
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {t('habitTargetLabel')}
              </span>
              <input
                type="number"
                min={0}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="10"
                className="mt-1.5 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {t('habitPresetsLabel')}
              </span>
              <input
                type="text"
                value={presetsText}
                onChange={(e) => setPresetsText(e.target.value)}
                placeholder="5, 10, 15, 20, 30"
                className="mt-1.5 w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
              />
            </label>
          </div>
        )}
      </DesignCard>

      {/* Block 3: Slot & Scope (This day only / From today onward / Every day of month) */}
      <DesignCard className="space-y-4">
        <div>
          <SectionHeader title={t('habitSlotLabel')} />
          <SegmentedButtons
            value={slotId}
            onChange={handleSlotChange}
            options={slots.map((s) => ({
              value: s.id,
              label: `${isAr ? s.nameAr : s.nameDe} (${s.time})`,
            }))}
          />
        </div>

        <div>
          <SectionHeader title={t('habitScopeLabel')} />
          <SegmentedButtons
            value={scope}
            onChange={(v) =>
              setScope(v as 'dayOnly' | 'fromDate' | 'allMonth')
            }
            options={[
              { value: 'dayOnly', label: t('habitScopeDayOnly') },
              { value: 'fromDate', label: t('habitScopeFromDate') },
              { value: 'allMonth', label: t('habitScopeAllMonth') },
            ]}
          />
        </div>
      </DesignCard>

      {/* Block 4: Timing (Flexible vs Time-bound) & Smart Reminder Settings */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={t('habitTimingLabel')}
          action={<Clock className="w-4 h-4 text-amber-500" />}
        />
        <SegmentedButtons
          value={timing}
          onChange={(v) => handleTimingChange(v as 'flexible' | 'timeBound')}
          options={[
            { value: 'flexible', label: t('habitTimingFlexible') },
            { value: 'timeBound', label: t('habitTimingTimeBound') },
          ]}
        />

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <AdatySwitchRow
            checked={remindIfNotDone}
            onChange={setRemindIfNotDone}
            label={t('habitRemindSwitch')}
          />

          {remindIfNotDone && (
            <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {t('habitRemindTimeLabel')}
                </span>
              </div>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="min-h-[40px] px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
              />
            </div>
          )}
        </div>
      </DesignCard>

      {/* Block 5: Icon & Color Pickers */}
      <DesignCard className="space-y-4">
        <div>
          <SectionHeader title={t('habitColorLabel')} />
          <div className="grid grid-cols-6 gap-2">
            {HABIT_COLORS.map((c) => {
              const active = color === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  className={`min-h-[44px] rounded-xl flex items-center justify-center border-2 transition active:scale-90 ${
                    active
                      ? 'border-slate-900 dark:border-white scale-105'
                      : 'border-transparent'
                  } ${c.bgClass}`}
                  aria-label={c.id}
                >
                  {active && <Check className="w-4 h-4 text-white stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <SectionHeader title={t('habitIconLabel')} />
          <div className="grid grid-cols-6 gap-2">
            {HABIT_ICONS.map((ic) => {
              const active = icon === ic;
              return (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={`min-h-[48px] rounded-xl flex items-center justify-center border transition active:scale-90 ${
                    active
                      ? 'bg-amber-500/20 border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <HabitIconBadge icon={ic} color={color} size="sm" />
                </button>
              );
            })}
          </div>
        </div>
      </DesignCard>

      {/* Block 6: Save, Archive & Delete Buttons */}
      <div className="space-y-2.5">
        <PrimaryButton onClick={handleSave} className="w-full">
          <Sparkles className="w-4 h-4" />
          <span>{t('habitSaveBtn')}</span>
        </PrimaryButton>

        {existingHabit && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <SecondaryButton
              onClick={async () => {
                await archiveHabit(existingHabit.id, !existingHabit.active);
                showToast(t('savedToast'));
                goBack();
              }}
              className="w-full"
            >
              {existingHabit.active ? (
                <>
                  <Archive className="w-4 h-4 text-amber-500" />
                  <span className="truncate">{t('habitArchiveBtn')}</span>
                </>
              ) : (
                <>
                  <ArchiveRestore className="w-4 h-4 text-emerald-500" />
                  <span className="truncate">{t('habitUnarchiveBtn')}</span>
                </>
              )}
            </SecondaryButton>

            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-sm flex items-center justify-center gap-2 active:scale-98 transition"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t('habitDeleteBtn')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Confirmation Dialog before Deleting */}
      {showDeleteConfirm && existingHabit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              {t('habitDeleteConfirmTitle')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('habitDeleteConfirmSub')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <SecondaryButton
                onClick={() => setShowDeleteConfirm(false)}
                className="w-full"
              >
                {t('cancelBtn')}
              </SecondaryButton>
              <button
                type="button"
                onClick={async () => {
                  await deleteHabit(existingHabit.id);
                  setShowDeleteConfirm(false);
                  showToast(t('savedToast'));
                  goBack();
                }}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-sm flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('deleteBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
