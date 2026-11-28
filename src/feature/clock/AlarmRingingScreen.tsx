import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  BellOff,
  BellRing,
  Check,
  Clock,
  Music,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { AlarmSoundSynthesizer } from '../../core/alarmUtils';
import {
  getSoundDisplayName,
  resolveBackgroundStyle,
} from '../../core/clockUtils';
import {
  formatDigits,
  formatHHMMDisplay,
  formatTodayHeaderDate,
} from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';

export const AlarmRingingScreen: React.FC = () => {
  const {
    settings,
    habits,
    alarms,
    ringingAlarmIds,
    snoozeRingingAlarm,
    dismissRingingAlarm,
    navigate,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);
  const synthRef = useRef<AlarmSoundSynthesizer | null>(null);

  const activeAlarm = useMemo(() => {
    if (ringingAlarmIds.length > 0) {
      return (
        alarms.find((a) => a.id === ringingAlarmIds[0]) || alarms[0] || null
      );
    }
    return alarms[0] || null;
  }, [alarms, ringingAlarmIds]);

  const linkedHabit = useMemo(
    () =>
      activeAlarm?.habitId
        ? habits.find((h) => h.id === activeAlarm.habitId && h.active) || null
        : null,
    [activeAlarm, habits]
  );

  // Start Web Audio / Custom audio alarm chime & vibration on mount, auto-stop after 5 minutes (300s)
  const [secondsRinging, setSecondsRinging] = useState<number>(0);

  useEffect(() => {
    if (!activeAlarm) return;
    const synth = new AlarmSoundSynthesizer();
    synthRef.current = synth;
    synth.start({
      volume: activeAlarm.volume ?? 85,
      gradualVolume: activeAlarm.gradualVolume,
      vibration: activeAlarm.vibration,
      soundType: activeAlarm.soundType,
      soundUri: activeAlarm.soundUri,
      onFallbackUsed: () => {
        showToast(t('soundPickerFallbackToast'));
      },
    });

    const secTimer = window.setInterval(() => {
      setSecondsRinging((prev) => prev + 1);
    }, 1000);

    return () => {
      synth.stop();
      synthRef.current = null;
      window.clearInterval(secTimer);
    };
  }, [activeAlarm, showToast, t]);

  // Auto-stop after 5 minutes (300 seconds) so it never drains the battery forever
  useEffect(() => {
    if (secondsRinging >= 300 && activeAlarm) {
      if (synthRef.current) synthRef.current.stop();
      dismissRingingAlarm(activeAlarm.id, false);
    }
  }, [secondsRinging, activeAlarm, dismissRingingAlarm]);

  if (!activeAlarm) {
    return (
      <div className="min-h-[520px] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <BellRing className="w-12 h-12 text-amber-500" />
        <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
          {isAr
            ? 'لا يوجد منبه يرن في هذه اللحظة'
            : 'Kein aktiv klingelnder Wecker'}
        </p>
        <button
          type="button"
          onClick={() => navigate('clock-hub')}
          className="min-h-[48px] px-6 rounded-2xl bg-amber-500 text-slate-950 text-xs font-extrabold"
        >
          {t('backBtn')}
        </button>
      </div>
    );
  }

  const now = new Date();
  const dateInfo = formatTodayHeaderDate(
    now,
    settings.language,
    settings.numberStyle
  );

  const currentSnoozeStep = activeAlarm.currentSnoozeStep || 0;
  const maxSnoozes = activeAlarm.snoozeCount || 3;
  const canSnooze = currentSnoozeStep < maxSnoozes;
  const snoozeFraction = Math.max(
    0,
    Math.min(1, (maxSnoozes - currentSnoozeStep) / Math.max(1, maxSnoozes))
  );

  const resolvedBg = resolveBackgroundStyle(activeAlarm.backgroundImageUri);

  const handleDoneHabit = async () => {
    if (synthRef.current) synthRef.current.stop();
    await dismissRingingAlarm(activeAlarm.id, true);
  };

  const handleSnooze = async () => {
    if (!canSnooze) return;
    if (synthRef.current) synthRef.current.stop();
    await snoozeRingingAlarm(activeAlarm.id);
  };

  const handleDismiss = async () => {
    if (synthRef.current) synthRef.current.stop();
    await dismissRingingAlarm(activeAlarm.id, false);
  };

  return (
    <div
      className="min-h-[540px] rounded-3xl text-white p-5 flex flex-col justify-between relative overflow-hidden border border-amber-500/30 shadow-2xl"
      style={{
        background: resolvedBg.gradientCss,
      }}
    >
      {/* Chosen Gallery Background Image with Subtle Slow Breathing Motion */}
      {resolvedBg.isCustomImage && resolvedBg.imageUrl && (
        <>
          <motion.img
            src={resolvedBg.imageUrl}
            alt="Alarm background"
            animate={
              motionCfg.tier === 'off'
                ? undefined
                : { scale: [1, 1.07, 1] }
            }
            transition={{
              duration: 14,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-slate-950/85 pointer-events-none" />
        </>
      )}

      {/* Subtle Ambient Animated Halo (safe < 1Hz pulse) */}
      <motion.div
        animate={
          motionCfg.tier === 'off'
            ? undefined
            : {
                scale: [1, 1.12, 1],
                opacity: [0.16, 0.3, 0.16],
              }
        }
        transition={{
          duration: 3.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="w-64 h-64 rounded-full bg-amber-500/30 blur-3xl absolute -top-16 left-1/2 -translate-x-1/2 pointer-events-none"
      />

      {/* Top Date & Active Sound Badge */}
      <div className="relative z-10 text-center space-y-1.5 pt-1">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-amber-200 text-xs font-extrabold">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {dateInfo.weekday} · {dateInfo.dateText}
          </span>
        </div>

        <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-white/75">
          <Music className="w-3 h-3 text-amber-400" />
          <span>
            {getSoundDisplayName(
              activeAlarm.soundType,
              activeAlarm.soundUri,
              settings.language
            )}
          </span>
        </div>

        {ringingAlarmIds.length > 1 && (
          <p className="text-[11px] font-bold text-amber-400">
            {isAr
              ? `+ ${formatDigits(
                  ringingAlarmIds.length - 1,
                  settings.language,
                  settings.numberStyle
                )} منبه آخر في الانتظار`
              : `+ ${ringingAlarmIds.length - 1} weiterer Wecker`}
          </p>
        )}
      </div>

      {/* Center Giant Time, Emoji & Label */}
      <div className="relative z-10 my-5 text-center space-y-3">
        <motion.div
          animate={
            motionCfg.tier === 'off'
              ? undefined
              : { rotate: [-6, 6, -6, 6, 0] }
          }
          transition={{
            duration: 1.4,
            repeat: Infinity,
            repeatDelay: 1.2,
          }}
          className="w-20 h-20 rounded-3xl bg-amber-500/20 backdrop-blur-xs border-2 border-amber-400/50 flex items-center justify-center text-4xl mx-auto shadow-lg"
        >
          {activeAlarm.emoji || '⏰'}
        </motion.div>

        <div className="text-5xl font-extrabold tabular-nums tracking-tight text-white drop-shadow-md">
          {formatHHMMDisplay(
            activeAlarm.time,
            settings.language,
            settings.timeFormat,
            settings.numberStyle
          )}
        </div>

        <h1
          dir="auto"
          className="text-lg font-extrabold text-amber-200 px-2 drop-shadow-xs"
        >
          {activeAlarm.label || t('clockTabAlarm')}
        </h1>

        {linkedHabit && (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-emerald-500/25 backdrop-blur-xs border border-emerald-400/50 text-emerald-100 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span>
              {t('alarmLinkedHabitBadge')} {linkedHabit.name}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Big Action Buttons: Done (Marks Habit) / Snooze (with countdown ring) / Dismiss */}
      <div className="relative z-10 space-y-2.5 pb-1">
        {linkedHabit && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleDoneHabit}
            className="w-full min-h-[54px] px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition"
          >
            <Check className="w-5 h-5 stroke-[3]" />
            <span>{t('alarmRingingDoneHabitBtn')}</span>
          </motion.button>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          {canSnooze ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleSnooze}
              className="min-h-[54px] px-3 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-xs border border-white/25 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition"
            >
              {/* Circular Snooze Countdown Ring */}
              <svg className="w-7 h-7 -rotate-90 shrink-0" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="3.5"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="3.5"
                  strokeDasharray={88}
                  strokeDashoffset={88 * (1 - snoozeFraction)}
                  strokeLinecap="round"
                />
              </svg>
              <div className="text-start">
                <div className="leading-tight">
                  {t('alarmRingingSnoozeBtn')} (
                  {formatDigits(
                    activeAlarm.snoozeMinutes || 5,
                    settings.language,
                    settings.numberStyle
                  )}{' '}
                  {isAr ? 'د' : 'Min'})
                </div>
                <div className="text-[10px] text-amber-300 font-bold">
                  {formatDigits(
                    `${currentSnoozeStep + 1}/${maxSnoozes}`,
                    settings.language,
                    settings.numberStyle
                  )}
                </div>
              </div>
            </motion.button>
          ) : (
            <div className="min-h-[54px] px-3 rounded-2xl bg-white/5 border border-white/10 text-slate-300 text-[11px] font-bold flex items-center justify-center text-center">
              {t('alarmRingingSnoozeExhausted')}
            </div>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleDismiss}
            className="min-h-[54px] px-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition"
          >
            <BellOff className="w-4 h-4 stroke-[2.5]" />
            <span>{t('alarmRingingDismissBtn')}</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
};
