import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Check, RotateCcw, X } from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { Habit } from '../../data/models';
import { formatDigits } from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { HabitIconBadge } from './HabitIconBadge';

export const NumberChooserModal: React.FC<{
  habit: Habit;
  currentValue?: number;
  onSelectValue: (val: number | undefined) => void;
  onClose: () => void;
}> = ({ habit, currentValue, onSelectValue, onClose }) => {
  const { settings, t } = useApp();
  const motionCfg = getMotionConfig(settings.motionTier);
  const [customInput, setCustomInput] = useState<string>(
    currentValue !== undefined && currentValue > 0 ? String(currentValue) : ''
  );

  const presets =
    habit.numberPresets && habit.numberPresets.length > 0
      ? habit.numberPresets
      : [5, 10, 15, 20, 30];

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customInput.replace(/[٠-٩]/g, (d) =>
      String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    ));
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onSelectValue(parsed === 0 ? undefined : parsed);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-3">
      <motion.div
        initial={{ opacity: 0, y: motionCfg.tier === 'off' ? 0 : 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.96 }}
        transition={motionCfg.springTransition}
        className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-2xl space-y-4"
      >
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto" />

        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <HabitIconBadge icon={habit.icon} color={habit.color} size="sm" />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {habit.name}
              </h3>
              {habit.targetValue && habit.targetValue > 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {t('targetLabel')}:{' '}
                  {formatDigits(
                    habit.targetValue,
                    settings.language,
                    settings.numberStyle
                  )}
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('closeBtn')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preset numbers fan out with spring stagger */}
        <div className="grid grid-cols-3 gap-2">
          {presets.map((num, idx) => {
            const isSelected = currentValue === num;
            return (
              <motion.button
                key={`${num}_${idx}`}
                type="button"
                initial={{
                  opacity: 0,
                  scale: motionCfg.tier === 'off' ? 1 : 0.7,
                  y: motionCfg.tier === 'off' ? 0 : 12,
                }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{
                  ...motionCfg.springTransition,
                  delay: motionCfg.tier === 'off' ? 0 : idx * 0.035,
                }}
                onClick={() => {
                  onSelectValue(num);
                  onClose();
                }}
                className={`min-h-[48px] rounded-2xl font-extrabold text-base tabular-nums border flex items-center justify-center transition active:scale-90 ${
                  isSelected
                    ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950 shadow-md'
                    : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-amber-500'
                }`}
              >
                {formatDigits(num, settings.language, settings.numberStyle)}
              </motion.button>
            );
          })}
        </div>

        {/* Custom number input */}
        <form onSubmit={handleApplyCustom} className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={99999}
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder={t('customNumberPlaceholder')}
            className="flex-1 min-h-[48px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="min-h-[48px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0 active:scale-95 transition"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>{t('applyNumberBtn')}</span>
          </button>
        </form>

        {/* Clear / Reset if value exists */}
        {currentValue !== undefined && currentValue > 0 && (
          <button
            type="button"
            onClick={() => {
              onSelectValue(undefined);
              onClose();
            }}
            className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1.5 active:scale-98 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t('clearNumberBtn')}</span>
          </button>
        )}
      </motion.div>
    </div>
  );
};
