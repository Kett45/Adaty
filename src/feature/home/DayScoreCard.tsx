import React from 'react';
import { motion } from 'motion/react';
import { Flame, Sparkles } from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { DesignCard } from '../../core/DesignSystem';
import { formatDigits } from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';

const CONFETTI_PIECES = [
  { x: -75, y: -38, color: 'bg-amber-400', delay: 0 },
  { x: -45, y: -55, color: 'bg-emerald-400', delay: 0.05 },
  { x: -15, y: -48, color: 'bg-sky-400', delay: 0.08 },
  { x: 20, y: -56, color: 'bg-rose-400', delay: 0.03 },
  { x: 52, y: -42, color: 'bg-violet-400', delay: 0.07 },
  { x: 80, y: -32, color: 'bg-amber-500', delay: 0.1 },
];

export const DayScoreCard: React.FC<{
  scheduledCount: number;
  completedCount: number;
  percent: number;
  isPerfectDay: boolean;
}> = ({ scheduledCount, completedCount, percent, isPerfectDay }) => {
  const { settings, t } = useApp();
  const motionCfg = getMotionConfig(settings.motionTier);

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset =
    circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  const getSubtitle = () => {
    if (scheduledCount === 0) return t('noHabitsYetSub');
    if (isPerfectDay) return t('dayScoreSubPerfect');
    if (completedCount === 0) return t('dayScoreSubZero');
    return t('dayScoreSubPartial');
  };

  return (
    <DesignCard className="relative overflow-hidden">
      {/* Gentle non-flashing confetti burst on 100% Perfect Day */}
      {isPerfectDay && motionCfg.enableParticles && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {CONFETTI_PIECES.map((p, idx) => (
            <motion.span
              key={idx}
              initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
              animate={{
                opacity: [0, 1, 0],
                x: p.x,
                y: p.y,
                scale: [0.5, 1.15, 0.7],
              }}
              transition={{
                duration: 1.35,
                delay: p.delay,
                ease: 'easeOut',
              }}
              className={`w-2.5 h-2.5 rounded-full ${p.color} absolute`}
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        {/* Left: Progress Ring with tabular percent */}
        <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-slate-100 dark:text-slate-800"
            />
            <motion.circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              animate={{ strokeDashoffset: strokeOffset }}
              transition={motionCfg.springTransition}
              className={
                isPerfectDay
                  ? 'text-emerald-500'
                  : 'text-amber-500'
              }
            />
          </svg>
          <span className="absolute text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatDigits(`${percent}%`, settings.language, settings.numberStyle)}
          </span>
        </div>

        {/* Center: Score Summary Text */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
              {t('dayScoreTitle')}
            </h2>
            <span aria-hidden="true" className="text-xs text-slate-400">
              ·
            </span>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
              {formatDigits(
                `${completedCount}/${scheduledCount}`,
                settings.language,
                settings.numberStyle
              )}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
            {getSubtitle()}
          </p>
        </div>

        {/* Right: Perfect Day or Streak Flame badge */}
        <div
          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border transition ${
            isPerfectDay
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
              : 'bg-amber-500/15 border-amber-500/30 text-amber-500'
          }`}
        >
          {isPerfectDay ? (
            <Sparkles className="w-5 h-5" />
          ) : (
            <Flame className="w-5 h-5" />
          )}
        </div>
      </div>
    </DesignCard>
  );
};
