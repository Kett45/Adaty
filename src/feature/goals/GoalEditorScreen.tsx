import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  GitBranchPlus,
  Link2,
  MoreVertical,
  Palette,
  Pin,
  Plus,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  formatPeriodKeyLabel,
  getKeepColorStyle,
  getMonthKeyFromISO,
  getWeekNumberAndKey,
  KEEP_CARD_COLORS,
  shiftMonthKey,
  shiftWeekKey,
} from '../../core/goalNoteUtils';
import { addDaysISO, formatDigits } from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { Goal, GoalStep } from '../../data/models';
import { KeepChecklistRow } from './KeepChecklistComponents';

export const GoalEditorScreen: React.FC = () => {
  const {
    settings,
    goals,
    goalSteps,
    selectedDate,
    editingGoalId,
    defaultGoalDraft,
    saveGoalWithSteps,
    deleteGoalWithUndo,
    convertStepsToGoals,
    goBack,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);

  const existingGoal = useMemo(
    () => goals.find((g) => g.id === editingGoalId) || null,
    [goals, editingGoalId]
  );

  const initialScope: Goal['scope'] =
    existingGoal?.scope || defaultGoalDraft?.scope || 'day';

  const getDefaultKeyForScope = (sc: Goal['scope']): string => {
    if (sc === 'open') return 'open';
    if (sc === 'month') return getMonthKeyFromISO(selectedDate);
    if (sc === 'week')
      return getWeekNumberAndKey(selectedDate, settings.firstDayOfWeek).weekKey;
    return selectedDate;
  };

  const initialPeriodKey =
    existingGoal?.periodKey ||
    defaultGoalDraft?.periodKey ||
    getDefaultKeyForScope(initialScope);

  const [title, setTitle] = useState<string>(existingGoal?.text || '');
  const [done, setDone] = useState<boolean>(existingGoal?.done || false);
  const [scope, setScope] = useState<Goal['scope']>(initialScope);
  const [periodKey, setPeriodKey] = useState<string>(initialPeriodKey);
  const [pinned, setPinned] = useState<boolean>(existingGoal?.pinned || false);
  const [archived, setArchived] = useState<boolean>(
    existingGoal?.archived || false
  );
  const [color, setColor] = useState<string>(
    existingGoal?.color || 'default'
  );
  const [textStyle, setTextStyle] = useState<'normal' | 'bold' | 'italic'>(
    existingGoal?.textStyle || 'normal'
  );
  const [parentGoalId, setParentGoalId] = useState<string | undefined>(
    existingGoal?.parentGoalId
  );

  const [steps, setSteps] = useState<GoalStep[]>(() => {
    if (!existingGoal) return [];
    return goalSteps
      .filter((s) => s.goalId === existingGoal.id)
      .sort((a, b) => a.order - b.order);
  });

  const [showPeriodSheet, setShowPeriodSheet] = useState(false);
  const [showColorPalette, setShowColorPalette] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showCompleteOffer, setShowCompleteOffer] = useState(false);

  const colorStyle = getKeepColorStyle(color);

  // Eligible parent goals:
  // - If week goal -> month goals
  // - If day goal -> week goals or month goals
  const eligibleParentGoals = useMemo(() => {
    if (scope === 'day') {
      return goals.filter(
        (g) =>
          g.id !== existingGoal?.id &&
          !g.archived &&
          (g.scope === 'week' || g.scope === 'month')
      );
    }
    if (scope === 'week') {
      return goals.filter(
        (g) =>
          g.id !== existingGoal?.id && !g.archived && g.scope === 'month'
      );
    }
    return [];
  }, [goals, scope, existingGoal?.id]);

  const doneStepsCount = steps.filter((s) => s.done).length;
  const totalStepsCount = steps.length;
  const progressPercent = done
    ? 100
    : totalStepsCount > 0
    ? Math.round((doneStepsCount / totalStepsCount) * 100)
    : 0;

  const handleScopeSwitch = (nextScope: Goal['scope']) => {
    setScope(nextScope);
    setPeriodKey(getDefaultKeyForScope(nextScope));
    setParentGoalId(undefined);
  };

  const shiftCurrentPeriod = (delta: number) => {
    if (scope === 'month') {
      setPeriodKey(shiftMonthKey(periodKey, delta));
    } else if (scope === 'week') {
      setPeriodKey(shiftWeekKey(periodKey, delta));
    } else if (scope === 'day') {
      setPeriodKey(addDaysISO(periodKey, delta));
    }
  };

  const handleAddStep = () => {
    const newStep: GoalStep = {
      id: `gstep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      goalId: existingGoal?.id || 'draft',
      text: '',
      done: false,
      order: steps.length,
      indent: 0,
    };
    setSteps((prev) => [...prev, newStep]);
  };

  const handleToggleStepDone = (id: string) => {
    setSteps((prev) => {
      const next = prev.map((s) =>
        s.id === id ? { ...s, done: !s.done } : s
      );
      const allNowDone =
        next.length > 0 && next.every((s) => s.done) && !done;
      if (allNowDone) {
        setShowCompleteOffer(true);
      } else {
        setShowCompleteOffer(false);
      }
      return next;
    });
  };

  const handleStepTextChange = (id: string, val: string) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, text: val } : s))
    );
  };

  const handleToggleStepIndent = (id: string) => {
    setSteps((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const nextIndent: 0 | 1 = s.indent === 0 ? 1 : 0;
        return { ...s, indent: nextIndent };
      })
    );
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const copy = [...steps];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    setSteps(copy.map((s, idx) => ({ ...s, order: idx })));
  };

  const handleDeleteStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const persistAndReturn = async () => {
    const trimmedTitle = title.trim();
    const validSteps = steps.filter((s) => s.text.trim().length > 0);

    if (!trimmedTitle && validSteps.length === 0) {
      if (existingGoal) {
        await deleteGoalWithUndo(existingGoal.id);
      }
      goBack();
      return;
    }

    const goalId =
      existingGoal?.id ||
      `goal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const goalToSave: Goal = {
      id: goalId,
      scope,
      periodKey: scope === 'open' ? 'open' : periodKey,
      text:
        trimmedTitle ||
        validSteps[0]?.text.trim() ||
        (isAr ? 'هدف جديد' : 'Neues Ziel'),
      done,
      order: existingGoal ? existingGoal.order : goals.length,
      parentGoalId,
      pinned,
      color,
      archived,
      createdAt: existingGoal?.createdAt || new Date().toISOString(),
      carriedOverFrom: existingGoal?.carriedOverFrom,
      textStyle,
    };

    await saveGoalWithSteps(goalToSave, validSteps);
    showToast(t('savedToast'));
    goBack();
  };

  const handleCopyPlainText = async () => {
    const lines = [
      `${done ? '[x]' : '[ ]'} ${title}`,
      ...steps.map(
        (s) =>
          `${s.indent === 1 ? '  ' : ''}${s.done ? '[x]' : '[ ]'} ${s.text}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast(t('goalCopiedToast'));
    } catch {
      showToast(t('goalCopiedToast'));
    }
    setShowMoreMenu(false);
  };

  const handleConvertSteps = async () => {
    if (!existingGoal) {
      // Save first then convert
      const goalId = `goal_${Date.now()}`;
      const validSteps = steps.filter((s) => s.text.trim().length > 0);
      const goalToSave: Goal = {
        id: goalId,
        scope,
        periodKey: scope === 'open' ? 'open' : periodKey,
        text: title.trim() || (isAr ? 'هدف رئيسي' : 'Hauptziel'),
        done,
        order: goals.length,
        parentGoalId,
        pinned,
        color,
        archived,
        createdAt: new Date().toISOString(),
        textStyle,
      };
      await saveGoalWithSteps(goalToSave, validSteps);
      await convertStepsToGoals(goalId);
    } else {
      await saveGoalWithSteps(existingGoal, steps);
      await convertStepsToGoals(existingGoal.id);
    }
    setShowMoreMenu(false);
  };

  return (
    <div
      className={`rounded-3xl border ${colorStyle.bgClass} ${colorStyle.borderClass} p-4 shadow-sm space-y-4 min-h-[460px] flex flex-col justify-between transition-colors`}
    >
      <div className="space-y-4">
        {/* Google Keep Top Bar: Back arrow + rounded buttons (Pin, Set Period, Archive) */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={persistAndReturn}
            className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-800 dark:text-slate-100 hover:bg-amber-500/20 active:scale-95 transition"
            aria-label={t('backBtn')}
          >
            {isAr ? (
              <ArrowRight className="w-5 h-5" />
            ) : (
              <ArrowLeft className="w-5 h-5" />
            )}
          </button>

          <div className="flex items-center gap-1.5">
            {/* Set Period pill button */}
            <button
              type="button"
              onClick={() => setShowPeriodSheet(!showPeriodSheet)}
              className="min-h-[40px] px-3 py-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 active:scale-95 transition"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate max-w-[135px]">
                {formatPeriodKeyLabel(
                  scope,
                  periodKey,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            </button>

            {/* Pin button */}
            <button
              type="button"
              onClick={() => setPinned(!pinned)}
              className={`w-10 h-10 rounded-2xl flex items-center justify-center transition active:scale-95 ${
                pinned
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              aria-label="Pin"
            >
              <Pin className="w-4 h-4" />
            </button>

            {/* Archive button */}
            <button
              type="button"
              onClick={() => setArchived(!archived)}
              className={`w-10 h-10 rounded-2xl flex items-center justify-center transition active:scale-95 ${
                archived
                  ? 'bg-amber-500/20 text-amber-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              aria-label="Archive"
            >
              {archived ? (
                <ArchiveRestore className="w-4 h-4" />
              ) : (
                <Archive className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Period & Parent Link Selector */}
        {showPeriodSheet && (
          <div className="p-3 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'month', label: t('goalScopeMonth') },
                  { id: 'week', label: t('goalScopeWeek') },
                  { id: 'day', label: t('goalScopeDay') },
                  { id: 'open', label: t('goalScopeOpen') },
                ] as const
              ).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleScopeSwitch(sc.id)}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    scope === sc.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            {scope !== 'open' && (
              <div className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl">
                <button
                  type="button"
                  onClick={() => shiftCurrentPeriod(-1)}
                  className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold"
                >
                  {isAr ? '→' : '←'}
                </button>
                <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatPeriodKeyLabel(
                    scope,
                    periodKey,
                    settings.language,
                    settings.numberStyle
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => shiftCurrentPeriod(1)}
                  className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold"
                >
                  {isAr ? '←' : '→'}
                </button>
              </div>
            )}

            {/* Parent Goal Link dropdown */}
            {eligibleParentGoals.length > 0 && (
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <Link2 className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t('goalParentLabel')}</span>
                </label>
                <select
                  value={parentGoalId || ''}
                  onChange={(e) =>
                    setParentGoalId(e.target.value || undefined)
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  <option value="">{t('goalNoParent')}</option>
                  {eligibleParentGoals.map((pg) => (
                    <option key={pg.id} value={pg.id}>
                      {pg.text} (
                      {formatPeriodKeyLabel(
                        pg.scope,
                        pg.periodKey,
                        settings.language,
                        settings.numberStyle
                      )}
                      )
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* Large Title Field + Main Goal Done Toggle + Thin Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDone(!done)}
              className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center shrink-0 transition ${
                done
                  ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950'
                  : 'border-slate-400 dark:border-slate-500 bg-transparent hover:border-amber-500'
              }`}
            >
              {done && <Check className="w-4 h-4 stroke-[3]" />}
            </button>

            <input
              type="text"
              dir="auto"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('goalTitlePlaceholder')}
              className={`w-full bg-transparent text-lg focus:outline-none ${
                textStyle === 'bold'
                  ? 'font-extrabold'
                  : textStyle === 'italic'
                  ? 'italic font-semibold'
                  : 'font-bold'
              } ${
                done
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            />
          </div>

          {/* Thin Goal Progress Bar */}
          {(totalStepsCount > 0 || done) && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                <span>
                  {formatDigits(
                    `${doneStepsCount}/${totalStepsCount}`,
                    settings.language,
                    settings.numberStyle
                  )}
                </span>
                <span>
                  {formatDigits(
                    `${progressPercent}%`,
                    settings.language,
                    settings.numberStyle
                  )}
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={motionCfg.springTransition}
                  className={`h-full ${
                    progressPercent === 100
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Offer to complete goal when all steps are ticked */}
          {showCompleteOffer && !done && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
                {t('goalAllStepsDonePrompt')}
              </span>
              <button
                type="button"
                onClick={() => {
                  setDone(true);
                  setShowCompleteOffer(false);
                }}
                className="min-h-[38px] px-3 py-1 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold shrink-0 active:scale-95 transition"
              >
                {t('goalCompleteYesBtn')}
              </button>
            </motion.div>
          )}
        </div>

        {/* Checklist Rows (6-dot drag handle, square checkbox, indent 0|1) */}
        <div className="space-y-0.5">
          {steps.map((step, idx) => (
            <KeepChecklistRow
              key={step.id}
              id={step.id}
              text={step.text}
              done={step.done}
              indent={step.indent}
              placeholder={t('goalStepPlaceholder')}
              isFirst={idx === 0}
              isLast={idx === steps.length - 1}
              onToggleDone={() => handleToggleStepDone(step.id)}
              onChangeText={(val) => handleStepTextChange(step.id, val)}
              onToggleIndent={() => handleToggleStepIndent(step.id)}
              onMoveUp={() => handleMoveStep(idx, -1)}
              onMoveDown={() => handleMoveStep(idx, 1)}
              onDelete={() => handleDeleteStep(step.id)}
              onEnterKey={handleAddStep}
            />
          ))}

          {/* Last row: "+ Add item / عنصر جديد" */}
          <button
            type="button"
            onClick={handleAddStep}
            className="w-full min-h-[44px] py-2 px-2 flex items-center gap-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 transition"
          >
            <Plus className="w-4 h-4" />
            <span>{t('goalAddItemBtn')}</span>
          </button>
        </div>
      </div>

      {/* Bottom Bar with small round buttons (Add, Color Palette, Text Style, More Menu, Save) */}
      <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-3">
        {showColorPalette && (
          <div className="flex items-center justify-between gap-2 p-2 rounded-2xl bg-slate-100 dark:bg-slate-800">
            {KEEP_CARD_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setColor(c.id)}
                className={`w-9 h-9 rounded-full ${c.swatchClass} border-2 flex items-center justify-center transition ${
                  color === c.id
                    ? 'border-slate-900 dark:border-white scale-110'
                    : 'border-transparent'
                }`}
                title={isAr ? c.labelAr : c.labelDe}
              >
                {color === c.id && <Check className="w-4 h-4 text-white" />}
              </button>
            ))}
          </div>
        )}

        {showMoreMenu && (
          <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 space-y-1.5">
            <button
              type="button"
              onClick={handleCopyPlainText}
              className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-700 flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <Copy className="w-4 h-4 text-amber-500" />
              <span>{isAr ? 'نسخ الهدف وخطواته كنص' : 'Als Text kopieren'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowPeriodSheet(true);
                setShowMoreMenu(false);
              }}
              className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-700 flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <Calendar className="w-4 h-4 text-amber-500" />
              <span>{t('goalMovePeriodTitle')}</span>
            </button>

            {steps.length > 0 && (
              <button
                type="button"
                onClick={handleConvertSteps}
                className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-700 flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                <GitBranchPlus className="w-4 h-4 text-amber-500" />
                <span>{t('goalConvertStepsBtn')}</span>
              </button>
            )}

            {existingGoal && (
              <button
                type="button"
                onClick={async () => {
                  await deleteGoalWithUndo(existingGoal.id);
                  goBack();
                }}
                className="w-full min-h-[42px] px-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center gap-2.5 text-xs font-bold"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('deleteBtn')}</span>
              </button>
            )}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {/* Add step round button */}
            <button
              type="button"
              onClick={handleAddStep}
              className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-amber-500/20 active:scale-95 transition"
              title={t('goalAddItemBtn')}
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Color palette round button */}
            <button
              type="button"
              onClick={() => {
                setShowColorPalette(!showColorPalette);
                setShowMoreMenu(false);
              }}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition active:scale-95 ${
                showColorPalette
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="Color"
            >
              <Palette className="w-4 h-4" />
            </button>

            {/* Text style cycle round button */}
            <button
              type="button"
              onClick={() =>
                setTextStyle((prev) =>
                  prev === 'normal'
                    ? 'bold'
                    : prev === 'bold'
                    ? 'italic'
                    : 'normal'
                )
              }
              className={`w-10 h-10 rounded-full flex items-center justify-center transition active:scale-95 ${
                textStyle !== 'normal'
                  ? 'bg-amber-500/20 text-amber-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="Text Style"
            >
              <Type className="w-4 h-4" />
            </button>

            {/* More menu round button */}
            <button
              type="button"
              onClick={() => {
                setShowMoreMenu(!showMoreMenu);
                setShowColorPalette(false);
              }}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition active:scale-95 ${
                showMoreMenu
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="More"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={persistAndReturn}
            className="min-h-[44px] px-4 py-2 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 active:scale-95 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t('saveBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
