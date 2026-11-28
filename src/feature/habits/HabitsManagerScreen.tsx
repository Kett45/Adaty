import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Clock,
  Edit2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SecondaryButton,
  SegmentedButtons,
} from '../../core/DesignSystem';
import { formatDigits, formatHHMMDisplay } from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { Habit } from '../../data/models';
import { HabitIconBadge } from './HabitIconBadge';

export const HabitsManagerScreen: React.FC = () => {
  const {
    settings,
    slots,
    habits,
    navigate,
    openHabitEditor,
    reorderHabitsInSlot,
    archiveHabit,
    deleteHabit,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [confirmDeleteHabit, setConfirmDeleteHabit] = useState<Habit | null>(
    null
  );

  const filteredHabits = useMemo(
    () =>
      habits
        .filter((h) => (tab === 'active' ? h.active : !h.active))
        .sort((a, b) => a.order - b.order),
    [habits, tab]
  );

  const handleMove = (slotId: string, habitId: string, direction: -1 | 1) => {
    const slotHabits = filteredHabits.filter((h) => h.slotId === slotId);
    const idx = slotHabits.findIndex((h) => h.id === habitId);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= slotHabits.length) return;

    const ids = slotHabits.map((h) => h.id);
    const [removed] = ids.splice(idx, 1);
    ids.splice(targetIdx, 0, removed);
    reorderHabitsInSlot(slotId, ids);
  };

  const getScopeLabel = (habit: Habit) => {
    if (habit.scope === 'dayOnly') {
      return `${t('habitScopeDayOnly')} (${formatDigits(
        habit.startDate,
        settings.language,
        settings.numberStyle
      )})`;
    }
    if (habit.scope === 'fromDate') {
      return `${t('habitScopeFromDate').split('(')[0].trim()} (${formatDigits(
        habit.startDate,
        settings.language,
        settings.numberStyle
      )})`;
    }
    return t('habitScopeAllMonth');
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenHabitsManager')}
        subtitle={t('smallPhoneVerified')}
        rightSlot={
          <button
            type="button"
            onClick={() => openHabitEditor(null, slots[0]?.id || null)}
            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{t('newHabitBtn')}</span>
          </button>
        }
      />

      {/* Block 1: Active vs Archived Tabs + Edit Slots shortcut */}
      <DesignCard className="space-y-3">
        <SegmentedButtons
          value={tab}
          onChange={(v) => setTab(v as 'active' | 'archived')}
          options={[
            {
              value: 'active',
              label: `${t('habitsActiveTab')} (${formatDigits(
                habits.filter((h) => h.active).length,
                settings.language,
                settings.numberStyle
              )})`,
            },
            {
              value: 'archived',
              label: `${t('habitsArchivedTab')} (${formatDigits(
                habits.filter((h) => !h.active).length,
                settings.language,
                settings.numberStyle
              )})`,
            },
          ]}
        />

        <SecondaryButton
          onClick={() => navigate('settings-slots')}
          className="w-full"
        >
          <Clock className="w-4 h-4 text-amber-500" />
          <span>{t('editSlotsBtn')}</span>
        </SecondaryButton>
      </DesignCard>

      {/* Block 2: Habits Grouped by Slot */}
      {filteredHabits.length === 0 ? (
        <DesignCard className="text-center py-8 px-4 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {t('noHabitsYetTitle')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            {t('noHabitsYetSub')}
          </p>
          {tab === 'active' && (
            <PrimaryButton
              onClick={() => openHabitEditor(null, slots[0]?.id || null)}
              className="mx-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{t('addFirstHabitBtn')}</span>
            </PrimaryButton>
          )}
        </DesignCard>
      ) : (
        <div className="space-y-3">
          {slots.map((slot) => {
            const slotHabits = filteredHabits.filter(
              (h) => h.slotId === slot.id
            );

            return (
              <DesignCard key={slot.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {isAr ? slot.nameAr : slot.nameDe}
                    </h2>
                    <span aria-hidden="true" className="text-xs text-slate-400">
                      ·
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatHHMMDisplay(
                        slot.time,
                        settings.language,
                        settings.timeFormat,
                        settings.numberStyle
                      )}
                    </span>
                  </div>

                  {tab === 'active' && (
                    <button
                      type="button"
                      onClick={() => openHabitEditor(null, slot.id)}
                      className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-bold text-slate-700 dark:text-slate-200 transition"
                    >
                      {t('addHabitToSlotBtn')}
                    </button>
                  )}
                </div>

                {slotHabits.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500 py-1">
                    {t('slotEmptyHint')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {slotHabits.map((habit, idx) => (
                      <motion.div
                        key={habit.id}
                        layout={motionCfg.tier !== 'off'}
                        transition={motionCfg.springTransition}
                        className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => openHabitEditor(habit.id)}
                          className="flex-1 min-h-[48px] flex items-center gap-2.5 text-start min-w-0"
                        >
                          <HabitIconBadge
                            icon={habit.icon}
                            color={habit.color}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {habit.name}
                            </p>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              <span>
                                {habit.type === 'number'
                                  ? isAr
                                    ? 'رقم'
                                    : 'Zahl'
                                  : isAr
                                  ? 'صح'
                                  : 'Check'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">
                                {getScopeLabel(habit)}
                              </span>
                            </div>
                          </div>
                        </button>

                        {/* Action buttons: Up/Down reorder, Edit, Archive, Delete */}
                        <div className="flex items-center gap-1 shrink-0">
                          {tab === 'active' && slotHabits.length > 1 && (
                            <div className="flex flex-col gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  handleMove(slot.id, habit.id, -1)
                                }
                                className="w-7 h-6 rounded-md bg-slate-200/70 dark:bg-slate-700/70 disabled:opacity-30 flex items-center justify-center text-slate-700 dark:text-slate-200"
                                aria-label={t('moveUpBtn')}
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === slotHabits.length - 1}
                                onClick={() => handleMove(slot.id, habit.id, 1)}
                                className="w-7 h-6 rounded-md bg-slate-200/70 dark:bg-slate-700/70 disabled:opacity-30 flex items-center justify-center text-slate-700 dark:text-slate-200"
                                aria-label={t('moveDownBtn')}
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => openHabitEditor(habit.id)}
                            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-amber-500"
                            aria-label={t('screenHabitEditor')}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              archiveHabit(habit.id, !habit.active);
                              showToast(t('savedToast'));
                            }}
                            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-amber-500"
                            aria-label={
                              habit.active
                                ? t('habitArchiveBtn')
                                : t('habitUnarchiveBtn')
                            }
                          >
                            {habit.active ? (
                              <Archive className="w-4 h-4" />
                            ) : (
                              <ArchiveRestore className="w-4 h-4 text-emerald-500" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteHabit(habit)}
                            className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                            aria-label={t('deleteBtn')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </DesignCard>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteHabit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              {t('habitDeleteConfirmTitle')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-white">
                {confirmDeleteHabit.name}
              </strong>{' '}
              — {t('habitDeleteConfirmSub')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <SecondaryButton
                onClick={() => setConfirmDeleteHabit(null)}
                className="w-full"
              >
                {t('cancelBtn')}
              </SecondaryButton>
              <button
                type="button"
                onClick={async () => {
                  await deleteHabit(confirmDeleteHabit.id);
                  setConfirmDeleteHabit(null);
                  showToast(t('savedToast'));
                }}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm flex items-center justify-center gap-1.5 active:scale-95 transition"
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
