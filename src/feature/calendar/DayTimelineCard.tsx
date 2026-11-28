import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Moon, Sun } from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { DesignCard, SectionHeader } from '../../core/DesignSystem';
import {
  formatDigits,
  formatHHMMDisplay,
  formatTimeDisplay,
  toISODate,
} from '../../core/dateUtils';
import { computeDayTimelineModel } from '../../core/mediaTimelineUtils';
import { getMotionConfig } from '../../core/animationSystem';

export const DayTimelineCard: React.FC<{ dateISO: string }> = ({ dateISO }) => {
  const { settings, slots, navigate, t } = useApp();
  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);

  const [now, setNow] = useState<Date>(() => new Date());

  // Refresh every minute while the app is open and on resume (Zero background work)
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const id = window.setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const todayISO = toISODate(now);
  const isToday = dateISO === todayISO;

  const model = useMemo(
    () => computeDayTimelineModel(dateISO, now, settings, slots),
    [dateISO, now, settings, slots]
  );

  const timeLeftFormatted = useMemo(() => {
    const h = formatDigits(
      model.hoursLeftPart,
      settings.language,
      settings.numberStyle
    );
    const m = formatDigits(
      model.minsLeftPart,
      settings.language,
      settings.numberStyle
    );
    return isAr ? `${h} س و ${m} د` : `${h} Std. ${m} Min.`;
  }, [
    model.hoursLeftPart,
    model.minsLeftPart,
    settings.language,
    settings.numberStyle,
    isAr,
  ]);

  const liveClockStr = formatTimeDisplay(
    now,
    settings.language,
    settings.timeFormat,
    settings.numberStyle
  );

  return (
    <DesignCard className="p-3.5 space-y-3">
      <SectionHeader
        title={t('timelineTitle')}
        action={
          <button
            type="button"
            onClick={() => navigate('settings-sleep')}
            className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1 transition"
          >
            <Moon className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('timelineEditSleepBtn')}</span>
          </button>
        }
      />

      {/* Top Summary Strip: Where user is now + Percent Finished + Time Left */}
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-2">
          <p className="text-[10px] font-bold text-slate-400">
            {t('timelineNowLabel')}
          </p>
          <p className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {isToday ? liveClockStr : dateISO < todayISO ? '24:00' : '00:00'}
          </p>
        </div>

        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/25 p-2">
          <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
            {t('timelinePassedLabel')}
          </p>
          <p className="text-xs font-extrabold text-amber-700 dark:text-amber-300 tabular-nums mt-0.5">
            {formatDigits(
              `${model.percentPassed}%`,
              settings.language,
              settings.numberStyle
            )}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-2">
          <p className="text-[10px] font-bold text-slate-400">
            {t('timelineLeftLabel')}
          </p>
          <p className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {timeLeftFormatted}
          </p>
        </div>
      </div>

      {/* Main 24-Hour Horizontal Day Timeline Bar with Gliding Arrow & Slots */}
      <div className="pt-5 pb-3 px-1 relative select-none">
        {/* Gliding Arrow Indicator showing where the user is now */}
        <motion.div
          initial={false}
          animate={{
            insetInlineStart: `${model.percentPassed}%`,
          }}
          transition={
            motionCfg.tier === 'off'
              ? { duration: 0 }
              : { type: 'spring', stiffness: 130, damping: 22 }
          }
          className="absolute top-0 -translate-x-1/2 rtl:translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
        >
          <span className="px-1.5 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[9px] font-extrabold shadow-xs whitespace-nowrap">
            ▼{' '}
            {formatDigits(
              `${model.percentPassed}%`,
              settings.language,
              settings.numberStyle
            )}
          </span>
          <span className="w-0.5 h-6 bg-amber-500 shadow-xs" />
        </motion.div>

        {/* 24-Hour Shaded Track:
            - Sleep hours = Dark/Black (bg-slate-900 dark:bg-slate-950)
            - Passed waking part = Light Grey (bg-slate-300 dark:bg-slate-700)
            - Remaining waking hours = Bright Amber/Sun (bg-amber-400/80 dark:bg-amber-400/75)
        */}
        <div className="w-full h-5 rounded-xl overflow-hidden flex border border-slate-200 dark:border-slate-700 shadow-2xs relative">
          {model.intervals.map((iv, idx) => {
            const widthPercent = ((iv.endMin - iv.startMin) / 1440) * 100;
            const bgClass =
              iv.type === 'sleep'
                ? 'bg-slate-900 dark:bg-slate-950'
                : iv.type === 'passed'
                ? 'bg-slate-300 dark:bg-slate-700'
                : 'bg-amber-400/85 dark:bg-amber-400/75';
            return (
              <div
                key={`${iv.type}_${idx}`}
                className={`h-full transition-colors duration-300 ${bgClass}`}
                style={{ width: `${widthPercent}%` }}
              />
            );
          })}

          {/* Slot Markers sitting on the timeline at their times */}
          {model.slotMarkers.map((sm) => (
            <div
              key={sm.id}
              style={{ insetInlineStart: `${sm.percent}%` }}
              className="absolute top-0 bottom-0 -translate-x-1/2 rtl:translate-x-1/2 flex flex-col items-center justify-center pointer-events-none"
            >
              <span
                className={`w-2 h-2 rounded-full border ${
                  sm.isPassed
                    ? 'bg-slate-700 border-white'
                    : 'bg-white border-slate-900'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Hour Scale Labels (00:00, Wake, 12:00, Sleep, 24:00) */}
        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-1.5 tabular-nums">
          <span>
            {formatDigits('00:00', settings.language, settings.numberStyle)}
          </span>
          <span className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
            <Sun className="w-3 h-3" />
            {formatHHMMDisplay(
              model.wakeHHMM,
              settings.language,
              settings.timeFormat,
              settings.numberStyle
            )}
          </span>
          <span>
            {formatDigits('12:00', settings.language, settings.numberStyle)}
          </span>
          <span className="text-slate-600 dark:text-slate-300 flex items-center gap-0.5">
            <Moon className="w-3 h-3" />
            {formatHHMMDisplay(
              model.sleepHHMM,
              settings.language,
              settings.timeFormat,
              settings.numberStyle
            )}
          </span>
          <span>
            {formatDigits('24:00', settings.language, settings.numberStyle)}
          </span>
        </div>
      </div>

      {/* Slots on the Timeline Strip */}
      <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-100 dark:border-slate-800/80">
        {model.slotMarkers.map((sm) => (
          <span
            key={sm.id}
            className={`px-2 py-1 rounded-xl text-[10px] font-extrabold inline-flex items-center gap-1 ${
              sm.isPassed
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                : 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border border-amber-500/30'
            }`}
          >
            <Clock className="w-3 h-3 shrink-0" />
            <span>{isAr ? sm.nameAr : sm.nameDe}</span>
            <span className="tabular-nums opacity-80">
              {formatHHMMDisplay(
                sm.time,
                settings.language,
                settings.timeFormat,
                settings.numberStyle
              )}
            </span>
          </span>
        ))}
      </div>

      {/* Color Legend */}
      <div className="flex items-center justify-between gap-2 flex-wrap text-[10px] font-bold text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-xs bg-slate-900 dark:bg-slate-950 border border-slate-600" />
          {t('timelineSleepShadeLegend')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 dark:bg-slate-700" />
          {t('timelinePassedShadeLegend')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" />
          {t('timelineWakingShadeLegend')}
        </span>
      </div>
    </DesignCard>
  );
};
