import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Crown,
  Droplets,
  Flame,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { DesignCard } from '../../core/DesignSystem';
import { formatDigits } from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';
import {
  AnimatedMascotAvatar,
  FLAME_LEVEL_META,
  MOOD_META,
} from '../streak/FlameMascotComponents';
import {
  FlameLevel,
  HabitStreakDetail,
  MascotMood,
  MonthlyFreezeSummary,
} from '../streak/streakSystem';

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
  bestStreakDetail?: HabitStreakDetail;
  anyFrozen?: boolean;
  anyMelting?: boolean;
  anyAtRisk?: boolean;
  freezeSummary?: MonthlyFreezeSummary;
  onOpenStreakStudio?: () => void;
}> = ({
  scheduledCount,
  completedCount,
  percent,
  isPerfectDay,
  bestStreakDetail,
  anyFrozen = false,
  anyMelting = false,
  anyAtRisk = false,
  freezeSummary,
  onOpenStreakStudio,
}) => {
  const { settings, t } = useApp();
  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);
  const [hideMascotBanner, setHideMascotBanner] = useState(false);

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

  const bestStreak = bestStreakDetail?.streak || 0;
  const bestLevel: FlameLevel = bestStreakDetail?.level || 'none';

  // Determine character mood and whether character should appear or hide quietly
  const mascotMood: MascotMood = isPerfectDay
    ? 'celebrating'
    : anyFrozen
    ? 'frozen'
    : anyAtRisk && percent < 50
    ? 'worried'
    : bestStreak >= 7 || percent >= 75
    ? 'proud'
    : bestStreak >= 3 || completedCount > 0
    ? 'happy'
    : 'sleepy';

  // Character appears at milestones, perfect days, active freeze/melt, at-risk streaks, or active progress; hides when nothing is happening
  const shouldShowMascotCompanion =
    !hideMascotBanner &&
    scheduledCount > 0 &&
    (isPerfectDay ||
      anyFrozen ||
      anyMelting ||
      anyAtRisk ||
      bestStreak >= 3 ||
      bestLevel === 'ember');

  const moodMeta = MOOD_META[mascotMood];
  const levelMeta = FLAME_LEVEL_META[bestLevel];

  return (
    <DesignCard className="relative overflow-hidden space-y-2.5">
      {/* Gentle non-flashing (< 3 Hz) confetti burst on 100% Perfect Day */}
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
                duration: 1.45,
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
              className={isPerfectDay ? 'text-emerald-500' : 'text-amber-500'}
            />
          </svg>
          <span className="absolute text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatDigits(
              `${percent}%`,
              settings.language,
              settings.numberStyle
            )}
          </span>
        </div>

        {/* Center: Score Summary Text */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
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
            {freezeSummary && (
              <span
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-300 text-[10px] font-extrabold tabular-nums"
                title={
                  isAr
                    ? 'دروع تجميد السلسلة المتبقية هذا الشهر'
                    : 'Verbleibende Frost-Schutzschilde'
                }
              >
                <Snowflake className="w-2.5 h-2.5" />
                {formatDigits(
                  freezeSummary.remainingCount,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
            {getSubtitle()}
          </p>
        </div>

        {/* Right: Interactive Streak Flame / Freeze Button */}
        <button
          type="button"
          onClick={onOpenStreakStudio}
          className={`min-w-[48px] h-12 px-2.5 rounded-2xl flex flex-col items-center justify-center shrink-0 border transition active:scale-95 ${
            anyFrozen
              ? 'bg-sky-500/15 border-sky-500/40 text-sky-500'
              : isPerfectDay
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
              : bestLevel === 'legendary'
              ? 'bg-gradient-to-br from-amber-500/20 to-fuchsia-500/20 border-amber-400/60 text-amber-500'
              : 'bg-amber-500/15 border-amber-500/30 text-amber-500'
          }`}
          title={
            isAr
              ? 'افتح الشعلة وشخصية شعلول'
              : 'Flamme & Maskottchen öffnen'
          }
        >
          <div className="flex items-center gap-0.5">
            {anyFrozen ? (
              <Snowflake className="w-4 h-4 text-sky-500" />
            ) : bestLevel === 'legendary' ? (
              <Crown className="w-4 h-4 text-amber-400 fill-amber-400" />
            ) : isPerfectDay ? (
              <Sparkles className="w-4 h-4" />
            ) : (
              <Flame
                className={`w-4 h-4 ${
                  bestStreak >= 3 ? 'fill-amber-500 text-amber-500' : ''
                }`}
              />
            )}
            {bestStreak > 0 && (
              <span className="text-xs font-extrabold tabular-nums">
                {formatDigits(
                  bestStreak,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            )}
          </div>
          <span className="text-[9px] font-bold opacity-85 truncate max-w-[56px]">
            {anyFrozen
              ? isAr
                ? 'مُجمدة'
                : 'Frost'
              : bestStreak >= 3
              ? isAr
                ? levelMeta.nameAr.split(' ')[0]
                : 'Serie'
              : isAr
              ? 'شعلول'
              : 'Funki'}
          </span>
        </button>
      </div>

      {/* Character Companion Appearance Bar (Appears when active, hides when quiet) */}
      <AnimatePresence>
        {shouldShowMascotCompanion && (
          <motion.div
            initial={
              motionCfg.tier === 'off'
                ? { opacity: 1 }
                : { opacity: 0, height: 0, y: -4 }
            }
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={motionCfg.springTransition}
            className={`rounded-2xl border p-2.5 flex items-center justify-between gap-2.5 ${moodMeta.accentClass}`}
          >
            <button
              type="button"
              onClick={onOpenStreakStudio}
              className="flex-1 flex items-center gap-2.5 text-start min-w-0"
            >
              <AnimatedMascotAvatar
                level={bestLevel}
                mood={mascotMood}
                isFrozen={anyFrozen}
                motionTier={settings.motionTier}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-extrabold">
                    {isAr ? moodMeta.labelAr : moodMeta.labelDe}
                  </span>
                  {anyMelting && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold">
                      <Droplets className="w-2.5 h-2.5 text-sky-400" />
                      <span>
                        {isAr ? 'ذاب الجليد!' : 'Eis geschmolzen!'}
                      </span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] opacity-90 truncate">
                  {isAr ? moodMeta.msgAr : moodMeta.msgDe}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setHideMascotBanner(true)}
              className="px-2 py-1 rounded-lg text-[10px] font-bold opacity-70 hover:opacity-100 shrink-0"
              title={isAr ? 'إخفاء مؤقتاً' : 'Ausblenden'}
            >
              {isAr ? 'إخفاء' : 'Aus'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </DesignCard>
  );
};
