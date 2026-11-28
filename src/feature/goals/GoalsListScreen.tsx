import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Plus,
  RefreshCw,
  Target,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SegmentedButtons,
} from '../../core/DesignSystem';
import { addDaysISO, formatDigits } from '../../core/dateUtils';
import {
  formatPeriodKeyLabel,
  getMonthKeyFromISO,
  getWeekNumberAndKey,
  shiftMonthKey,
  shiftWeekKey,
} from '../../core/goalNoteUtils';
import { Goal } from '../../data/models';
import { CompactGoalRow } from './KeepChecklistComponents';
import { AnimatedMascotAvatar } from '../streak/FlameMascotComponents';

export const GoalsListScreen: React.FC = () => {
  const {
    settings,
    goals,
    selectedDate,
    openGoalEditor,
    quickAddGoal,
    toggleGoalDone,
    reorderGoals,
    deleteGoalWithUndo,
    carryOverGoals,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';

  const [activeScope, setActiveScope] = useState<Goal['scope']>('month');
  const [monthKey, setMonthKey] = useState<string>(() =>
    getMonthKeyFromISO(selectedDate)
  );
  const [weekKey, setWeekKey] = useState<string>(
    () =>
      getWeekNumberAndKey(selectedDate, settings.firstDayOfWeek).weekKey
  );
  const [dayKey, setDayKey] = useState<string>(selectedDate);
  const [quickText, setQuickText] = useState<string>('');
  const [showArchived, setShowArchived] = useState<boolean>(false);

  const currentPeriodKey =
    activeScope === 'month'
      ? monthKey
      : activeScope === 'week'
      ? weekKey
      : activeScope === 'day'
      ? dayKey
      : 'open';

  const periodGoals = useMemo(() => {
    return goals
      .filter(
        (g) =>
          g.scope === activeScope &&
          (activeScope === 'open' || g.periodKey === currentPeriodKey) &&
          (showArchived ? true : !g.archived)
      )
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return a.order - b.order;
      });
  }, [goals, activeScope, currentPeriodKey, showArchived]);

  // Unfinished goals from previous month/week/day eligible for carry-over
  const unfinishedPreviousGoals = useMemo(() => {
    if (activeScope === 'open') return [];
    return goals.filter(
      (g) =>
        g.scope === activeScope &&
        !g.done &&
        !g.archived &&
        g.periodKey < currentPeriodKey
    );
  }, [goals, activeScope, currentPeriodKey]);

  const shiftPeriod = (delta: number) => {
    if (activeScope === 'month') {
      setMonthKey(shiftMonthKey(monthKey, delta));
    } else if (activeScope === 'week') {
      setWeekKey(shiftWeekKey(weekKey, delta));
    } else if (activeScope === 'day') {
      setDayKey(addDaysISO(dayKey, delta));
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickText.trim()) return;
    await quickAddGoal(quickText, activeScope, currentPeriodKey);
    setQuickText('');
  };

  const handleMoveOrder = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= periodGoals.length) return;
    const ids = periodGoals.map((g) => g.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIdx, 0, moved);
    reorderGoals(ids);
  };

  const doneCount = periodGoals.filter((g) => g.done).length;

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenGoalsList')}
        subtitle={t('smallPhoneVerified')}
        rightSlot={
          <button
            type="button"
            onClick={() =>
              openGoalEditor(null, activeScope, currentPeriodKey)
            }
            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{t('goalNewFullBtn')}</span>
          </button>
        }
      />

      {/* Block 1: 4 Scope Tabs (Month / Week / Day / Open) + Period Switcher */}
      <DesignCard className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {(
            [
              { value: 'month', label: t('goalScopeMonth') },
              { value: 'week', label: t('goalScopeWeek') },
              { value: 'day', label: t('goalScopeDay') },
              { value: 'open', label: t('goalScopeOpen') },
            ] as const
          ).map((tab) => {
            const active = activeScope === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setActiveScope(tab.value)}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-bold border transition active:scale-95 ${
                  active
                    ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeScope !== 'open' && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
            >
              {isAr ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            <div className="text-center">
              <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {formatPeriodKeyLabel(
                  activeScope,
                  currentPeriodKey,
                  settings.language,
                  settings.numberStyle
                )}
              </p>
              <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {formatDigits(
                  `${doneCount}/${periodGoals.length}`,
                  settings.language,
                  settings.numberStyle
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
            >
              {isAr ? (
                <ChevronLeft className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>
        )}
      </DesignCard>

      {/* Block 2: Carry-over Banner if unfinished goals from earlier periods exist */}
      {unfinishedPreviousGoals.length > 0 && (
        <DesignCard className="bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-500/40 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
              {t('goalCarryOverBannerTitle')} (
              {formatDigits(
                unfinishedPreviousGoals.length,
                settings.language,
                settings.numberStyle
              )}
              )
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
              {unfinishedPreviousGoals.map((g) => g.text).join(' · ')}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              carryOverGoals(
                unfinishedPreviousGoals.map((g) => g.id),
                activeScope,
                currentPeriodKey
              )
            }
            className="min-h-[42px] px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shrink-0 active:scale-95 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('goalCarryOverBtn')}</span>
          </button>
        </DesignCard>
      )}

      {/* Block 3: Quick One-Line Goal Add */}
      <DesignCard className="p-2.5">
        <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
          <input
            type="text"
            dir="auto"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder={t('goalQuickAddPlaceholder')}
            className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="w-11 h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 active:scale-95 transition"
            aria-label="Quick Add Goal"
          >
            <CornerDownLeft className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>
      </DesignCard>

      {/* Block 4: Compact Goals List (~40dp rows) */}
      {periodGoals.length === 0 ? (
        <DesignCard className="text-center py-7 px-4 space-y-3">
          <div className="flex justify-center">
            <AnimatedMascotAvatar
              level="spark"
              mood="happy"
              isFrozen={false}
              motionTier={settings.motionTier}
              size="md"
            />
          </div>
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {t('goalEmptyTitle')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
            {t('goalEmptySub')}
          </p>
          <PrimaryButton
            onClick={() =>
              openGoalEditor(null, activeScope, currentPeriodKey)
            }
            className="mx-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{t('goalNewFullBtn')}</span>
          </PrimaryButton>
        </DesignCard>
      ) : (
        <div className="space-y-2">
          {periodGoals.map((goal, idx) => (
            <CompactGoalRow
              key={goal.id}
              goal={goal}
              onOpenEditor={() => openGoalEditor(goal.id)}
              onToggleDone={() => toggleGoalDone(goal.id)}
              onDelete={() => deleteGoalWithUndo(goal.id)}
              onMoveUp={
                periodGoals.length > 1 && idx > 0
                  ? () => handleMoveOrder(idx, -1)
                  : undefined
              }
              onMoveDown={
                periodGoals.length > 1 && idx < periodGoals.length - 1
                  ? () => handleMoveOrder(idx, 1)
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {/* Block 5: Show Archived Switch */}
      <DesignCard className="p-2">
        <AdatySwitchRow
          checked={showArchived}
          onChange={setShowArchived}
          label={t('goalShowArchivedSwitch')}
        />
      </DesignCard>
    </div>
  );
};
