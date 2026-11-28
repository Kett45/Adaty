import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  IndentDecrease,
  IndentIncrease,
  Link2,
  Pin,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { Goal } from '../../data/models';
import { formatDigits } from '../../core/dateUtils';
import {
  calculateGoalProgress,
  formatPeriodKeyLabel,
  getKeepColorStyle,
} from '../../core/goalNoteUtils';
import { getMotionConfig } from '../../core/animationSystem';

/**
 * Six-dot Google Keep drag handle + indent/outdent + animated drawn strike-through
 */
export const KeepChecklistRow: React.FC<{
  id: string;
  text: string;
  done: boolean;
  indent: 0 | 1;
  placeholder: string;
  isFirst: boolean;
  isLast: boolean;
  onToggleDone: () => void;
  onChangeText: (val: string) => void;
  onToggleIndent: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onEnterKey?: () => void;
  extraAction?: React.ReactNode;
}> = ({
  text,
  done,
  indent,
  placeholder,
  isFirst,
  isLast,
  onToggleDone,
  onChangeText,
  onToggleIndent,
  onMoveUp,
  onMoveDown,
  onDelete,
  onEnterKey,
  extraAction,
}) => {
  const { settings, t } = useApp();
  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);

  return (
    <motion.div
      layout={motionCfg.tier !== 'off'}
      animate={{
        paddingInlineStart: indent === 1 ? 24 : 0,
      }}
      transition={motionCfg.springTransition}
      className="min-h-[42px] py-1 flex items-center gap-1.5 group border-b border-slate-100/80 dark:border-slate-800/70"
    >
      {/* 6-dot drag handle + quick up/down reorder */}
      <div className="flex items-center gap-0.5 shrink-0 text-slate-400 dark:text-slate-500">
        <GripVertical className="w-4 h-4" />
        <div className="flex flex-col">
          <button
            type="button"
            disabled={isFirst}
            onClick={onMoveUp}
            className="w-5 h-4 flex items-center justify-center disabled:opacity-25 hover:text-amber-500"
            aria-label={t('moveUpBtn')}
          >
            <ArrowUp className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={onMoveDown}
            className="w-5 h-4 flex items-center justify-center disabled:opacity-25 hover:text-amber-500"
            aria-label={t('moveDownBtn')}
          >
            <ArrowDown className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Empty square checkbox like Google Keep */}
      <button
        type="button"
        onClick={onToggleDone}
        className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition ${
          done
            ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950'
            : 'border-slate-400 dark:border-slate-500 bg-transparent hover:border-amber-500'
        }`}
      >
        {done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
      </button>

      {/* Text input with drawn strike-through line animation and auto RTL/LTR direction */}
      <div className="relative flex-1 min-w-0 flex items-center">
        <input
          type="text"
          dir="auto"
          value={text}
          onChange={(e) => onChangeText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onEnterKey) {
              e.preventDefault();
              onEnterKey();
            }
          }}
          placeholder={placeholder}
          className={`w-full bg-transparent text-sm py-1.5 px-1 focus:outline-none transition ${
            done
              ? 'text-slate-400 dark:text-slate-500'
              : 'text-slate-900 dark:text-slate-100 font-medium'
          }`}
        />
        {/* Animated drawn strike-through line */}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{
            width: done && text.length > 0 ? '96%' : '0%',
            opacity: done ? 1 : 0,
          }}
          transition={{
            duration: motionCfg.tier === 'off' ? 0.01 : 0.22,
            ease: 'easeOut',
          }}
          className="pointer-events-none absolute top-1/2 start-1 h-[1.5px] bg-slate-400 dark:bg-slate-500"
        />
      </div>

      {/* Indent / Outdent button (1 level deep limit) */}
      <button
        type="button"
        onClick={onToggleIndent}
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition ${
          indent === 1
            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
            : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title={indent === 1 ? t('goalOutdentBtn') : t('goalIndentBtn')}
      >
        {indent === 1 ? (
          isAr ? (
            <IndentIncrease className="w-4 h-4" />
          ) : (
            <IndentDecrease className="w-4 h-4" />
          )
        ) : isAr ? (
          <IndentDecrease className="w-4 h-4" />
        ) : (
          <IndentIncrease className="w-4 h-4" />
        )}
      </button>

      {extraAction}

      {/* Delete row button */}
      <button
        type="button"
        onClick={onDelete}
        className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center shrink-0 transition"
        aria-label={t('deleteBtn')}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
};

/**
 * Compact ~40dp Goal Row for Lists, Home, Month, and Week screens
 */
export const CompactGoalRow: React.FC<{
  goal: Goal;
  onOpenEditor: () => void;
  onToggleDone: () => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}> = ({
  goal,
  onOpenEditor,
  onToggleDone,
  onDelete,
  onMoveUp,
  onMoveDown,
}) => {
  const { settings, goals, goalSteps, t } = useApp();
  const motionCfg = getMotionConfig(settings.motionTier);
  const colorStyle = getKeepColorStyle(goal.color);
  const progress = calculateGoalProgress(goal, goalSteps, goals);
  const parentGoal = goal.parentGoalId
    ? goals.find((g) => g.id === goal.parentGoalId)
    : undefined;

  const hasSubItems = progress.totalSteps > 0 || progress.linkedTotal > 0;
  const totalCount = progress.totalSteps + progress.linkedTotal;
  const doneCount = progress.doneSteps + progress.linkedDone;

  return (
    <motion.div
      layout={motionCfg.tier !== 'off'}
      transition={motionCfg.springTransition}
      className={`rounded-xl border ${colorStyle.bgClass} ${colorStyle.borderClass} px-2.5 py-1.5 transition`}
    >
      <div className="min-h-[40px] flex items-center justify-between gap-2">
        {/* Checkbox */}
        <button
          type="button"
          onClick={onToggleDone}
          className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition ${
            goal.done
              ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950'
              : 'border-slate-400 dark:border-slate-500 bg-transparent hover:border-amber-500'
          }`}
        >
          {goal.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
        </button>

        {/* Main clickable title & metadata */}
        <button
          type="button"
          onClick={onOpenEditor}
          className="flex-1 min-w-0 text-start py-0.5 focus:outline-none"
        >
          <div className="flex items-center gap-1.5">
            {goal.pinned && (
              <Pin className="w-3 h-3 text-amber-500 shrink-0 rotate-45" />
            )}
            <p
              dir="auto"
              className={`text-xs truncate transition ${
                goal.textStyle === 'bold'
                  ? 'font-extrabold'
                  : goal.textStyle === 'italic'
                  ? 'italic font-semibold'
                  : 'font-bold'
              } ${
                goal.done
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {goal.text}
            </p>
          </div>

          {/* Unboxed metadata row if parent linked or carried over */}
          {(parentGoal || goal.carriedOverFrom) && (
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {parentGoal && (
                <span className="flex items-center gap-0.5 truncate">
                  <Link2 className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                  <span className="truncate">{parentGoal.text}</span>
                </span>
              )}
              {parentGoal && goal.carriedOverFrom && (
                <span aria-hidden="true">·</span>
              )}
              {goal.carriedOverFrom && (
                <span className="truncate">
                  {t('goalCarriedFromBadge')}{' '}
                  {formatPeriodKeyLabel(
                    goal.scope,
                    goal.carriedOverFrom,
                    settings.language,
                    settings.numberStyle
                  )}
                </span>
              )}
            </div>
          )}
        </button>

        {/* Right side: Progress count (3/5), reorder, delete */}
        <div className="flex items-center gap-1 shrink-0">
          {hasSubItems && (
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums px-1">
              {formatDigits(
                `${doneCount}/${totalCount}`,
                settings.language,
                settings.numberStyle
              )}
            </span>
          )}

          {onMoveUp && onMoveDown && (
            <div className="flex flex-col">
              <button
                type="button"
                onClick={onMoveUp}
                className="w-5 h-4 flex items-center justify-center text-slate-400 hover:text-amber-500"
                aria-label={t('moveUpBtn')}
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={onMoveDown}
                className="w-5 h-4 flex items-center justify-center text-slate-400 hover:text-amber-500"
                aria-label={t('moveDownBtn')}
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onDelete}
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center transition"
            aria-label={t('deleteBtn')}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Thin animated progress bar when goal has steps or linked child goals */}
      {hasSubItems && (
        <div className="w-full h-1 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden mt-1">
          <motion.div
            initial={false}
            animate={{ width: `${progress.percent}%` }}
            transition={motionCfg.springTransition}
            className={`h-full ${
              progress.percent === 100 ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
        </div>
      )}
    </motion.div>
  );
};
