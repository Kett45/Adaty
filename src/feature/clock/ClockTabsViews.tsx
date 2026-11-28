import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BellOff,
  ChevronDown,
  ChevronUp,
  Copy,
  Flag,
  Image as ImageIcon,
  Moon,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import { AlarmSoundSynthesizer } from '../../core/alarmUtils';
import {
  computeCityTimeInfo,
  formatDurationHHMMSS,
  formatStopwatchTime,
  getSoundDisplayName,
  resolveBackgroundStyle,
} from '../../core/clockUtils';
import { formatDigits } from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';

// =========================================================
// 1. TIMER TAB VIEW (3 Wheels, Preset Chips, Multi-Timers)
// =========================================================

export const TimerTabView: React.FC = () => {
  const {
    settings,
    timers,
    timerPresets,
    soundDraft,
    backgroundDraft,
    openSoundPicker,
    openBackgroundPicker,
    startNewTimer,
    pauseOrResumeTimer,
    addOneMinuteToTimer,
    dismissOrDeleteTimer,
    saveTimerPreset,
    deleteTimerPreset,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);
  const synthRef = useRef<AlarmSoundSynthesizer | null>(null);

  const [hours, setHours] = useState<number>(0);
  const [minutes, setMinutes] = useState<number>(10);
  const [seconds, setSeconds] = useState<number>(0);
  const [label, setLabel] = useState<string>('');
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(
    'preset_10m'
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Tick UI every 250ms while any timer is running
  useEffect(() => {
    const hasActive = timers.some((tm) => tm.state === 'running');
    if (!hasActive) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [timers]);

  // Play sound while any timer is in 'ringing' state
  const ringingTimer = useMemo(
    () => timers.find((tm) => tm.state === 'ringing') || null,
    [timers]
  );

  useEffect(() => {
    if (!ringingTimer) {
      if (synthRef.current) {
        synthRef.current.stop();
        synthRef.current = null;
      }
      return;
    }

    const synth = new AlarmSoundSynthesizer();
    synthRef.current = synth;
    const isFile = ringingTimer.soundUri.startsWith('name:');
    const isRec = ringingTimer.soundUri.startsWith('data:audio');
    synth.start({
      volume: 85,
      gradualVolume: false,
      vibration: true,
      soundType: isFile ? 'file' : isRec ? 'recording' : 'system',
      soundUri: ringingTimer.soundUri,
    });

    return () => {
      synth.stop();
      synthRef.current = null;
    };
  }, [ringingTimer]);

  const totalChosenMs = (hours * 3600 + minutes * 60 + seconds) * 1000;

  const vibrateTick = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(8);
      } catch {
        // ignore
      }
    }
  };

  const shiftHours = (delta: number) => {
    vibrateTick();
    setSelectedPresetId(null);
    setHours((prev) => (prev + delta + 100) % 100);
  };

  const shiftMinutes = (delta: number) => {
    vibrateTick();
    setSelectedPresetId(null);
    setMinutes((prev) => (prev + delta + 60) % 60);
  };

  const shiftSeconds = (delta: number) => {
    vibrateTick();
    setSelectedPresetId(null);
    setSeconds((prev) => (prev + delta + 60) % 60);
  };

  const handleSelectPreset = (presetId: string, durationMs: number) => {
    vibrateTick();
    setSelectedPresetId(presetId);
    const totalSec = Math.round(durationMs / 1000);
    setHours(Math.floor(totalSec / 3600));
    setMinutes(Math.floor((totalSec % 3600) / 60));
    setSeconds(totalSec % 60);
  };

  const handleSaveCurrentAsPreset = async () => {
    if (totalChosenMs <= 0) return;
    const formatted = formatDurationHHMMSS(
      totalChosenMs,
      'de',
      'western'
    );
    const presetLabel =
      label.trim() ||
      (hours > 0
        ? formatted.full
        : `${formatted.minutes}:${formatted.seconds}`);
    await saveTimerPreset(presetLabel, totalChosenMs);
    showToast(t('savedToast'));
  };

  const handleStart = async () => {
    if (totalChosenMs <= 0) return;
    await startNewTimer(
      totalChosenMs,
      label.trim(),
      soundDraft.soundUri || 'gentle_chime',
      backgroundDraft.backgroundImageUri || 'bg:golden_dawn'
    );
    setLabel('');
  };

  return (
    <div className="space-y-3.5">
      {/* Active & Ringing Timers Cards */}
      {timers.length > 0 && (
        <div className="space-y-2.5">
          {timers.map((tm) => {
            const liveRemaining =
              tm.state === 'running' && tm.endTimestamp
                ? Math.max(0, tm.endTimestamp - nowMs)
                : tm.remainingMs;
            const fraction =
              tm.durationMs > 0
                ? Math.max(0, Math.min(1, liveRemaining / tm.durationMs))
                : 0;
            const formatted = formatDurationHHMMSS(
              liveRemaining,
              settings.language,
              settings.numberStyle
            );
            const isRinging = tm.state === 'ringing';
            const bgStyle = resolveBackgroundStyle(tm.imageUri);

            return (
              <DesignCard
                key={tm.id}
                className={`p-3.5 relative overflow-hidden ${
                  isRinging
                    ? 'border-amber-500 ring-2 ring-amber-500/50 text-white'
                    : ''
                }`}
              >
                {isRinging && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: bgStyle.gradientCss }}
                  />
                )}

                <div className="relative z-10 flex items-center justify-between gap-3">
                  {/* Countdown Ring + Time */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                      <svg
                        className="w-14 h-14 -rotate-90"
                        viewBox="0 0 56 56"
                      >
                        <circle
                          cx="28"
                          cy="28"
                          r="23"
                          fill="none"
                          stroke="currentColor"
                          className="text-slate-200 dark:text-slate-800 opacity-30"
                          strokeWidth="4.5"
                        />
                        <circle
                          cx="28"
                          cy="28"
                          r="23"
                          fill="none"
                          stroke="#f59e0b"
                          strokeWidth="4.5"
                          strokeDasharray={144.5}
                          strokeDashoffset={144.5 * (1 - fraction)}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-[10px] font-extrabold tabular-nums">
                        {formatDigits(
                          `${Math.round(fraction * 100)}%`,
                          settings.language,
                          settings.numberStyle
                        )}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p
                        dir="auto"
                        className={`text-xs font-extrabold truncate ${
                          isRinging
                            ? 'text-amber-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {isRinging
                          ? t('timerRingingTitle')
                          : tm.label || t('clockTabTimer')}
                      </p>
                      <p className="text-2xl font-extrabold tabular-nums tracking-tight">
                        {formatted.full}
                      </p>
                    </div>
                  </div>

                  {/* Controls: Pause/Resume, +1m, Dismiss/Delete */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => addOneMinuteToTimer(tm.id)}
                      className="min-h-[38px] px-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-extrabold active:scale-95 transition"
                    >
                      {t('timerPlusOneMinBtn')}
                    </button>

                    {!isRinging && (
                      <button
                        type="button"
                        onClick={() => pauseOrResumeTimer(tm.id)}
                        className="w-10 h-10 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 flex items-center justify-center active:scale-95 transition"
                        title={
                          tm.state === 'running'
                            ? t('timerPauseBtn')
                            : t('timerResumeBtn')
                        }
                      >
                        {tm.state === 'running' ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => dismissOrDeleteTimer(tm.id)}
                      className={`min-h-[38px] px-2.5 rounded-xl flex items-center justify-center gap-1 text-xs font-extrabold active:scale-95 transition ${
                        isRinging
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-500'
                      }`}
                    >
                      {isRinging ? (
                        <>
                          <BellOff className="w-3.5 h-3.5" />
                          <span>{t('timerDismissRingBtn')}</span>
                        </>
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </DesignCard>
            );
          })}
        </div>
      )}

      {/* Samsung Clock 3-Wheel Picker Card (Hours : Minutes : Seconds) */}
      <DesignCard className="p-4 space-y-3.5">
        <div
          dir="ltr"
          className="grid grid-cols-3 gap-2 text-center items-center"
        >
          {/* Hours Column (0..99) */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-bold text-slate-400">
              {t('timerHoursCol')}
            </span>
            <button
              type="button"
              onClick={() => shiftHours(1)}
              className="w-12 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <div className="text-xs font-bold text-slate-300 dark:text-slate-600 tabular-nums">
              {formatDigits(
                String((hours + 99) % 100).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <div className="w-20 h-14 rounded-2xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 flex items-center justify-center text-2xl font-extrabold tabular-nums shadow-sm">
              {formatDigits(
                String(hours).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <div className="text-xs font-bold text-slate-300 dark:text-slate-600 tabular-nums">
              {formatDigits(
                String((hours + 1) % 100).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <button
              type="button"
              onClick={() => shiftHours(-1)}
              className="w-12 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Minutes Column (0..59) */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-bold text-slate-400">
              {t('timerMinutesCol')}
            </span>
            <button
              type="button"
              onClick={() => shiftMinutes(1)}
              className="w-12 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <div className="text-xs font-bold text-slate-300 dark:text-slate-600 tabular-nums">
              {formatDigits(
                String((minutes + 59) % 60).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <div className="w-20 h-14 rounded-2xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 flex items-center justify-center text-2xl font-extrabold tabular-nums shadow-sm">
              {formatDigits(
                String(minutes).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <div className="text-xs font-bold text-slate-300 dark:text-slate-600 tabular-nums">
              {formatDigits(
                String((minutes + 1) % 60).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <button
              type="button"
              onClick={() => shiftMinutes(-1)}
              className="w-12 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Seconds Column (0..59) */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[11px] font-bold text-slate-400">
              {t('timerSecondsCol')}
            </span>
            <button
              type="button"
              onClick={() => shiftSeconds(1)}
              className="w-12 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <div className="text-xs font-bold text-slate-300 dark:text-slate-600 tabular-nums">
              {formatDigits(
                String((seconds + 59) % 60).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <div className="w-20 h-14 rounded-2xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 flex items-center justify-center text-2xl font-extrabold tabular-nums shadow-sm">
              {formatDigits(
                String(seconds).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <div className="text-xs font-bold text-slate-300 dark:text-slate-600 tabular-nums">
              {formatDigits(
                String((seconds + 1) % 60).padStart(2, '0'),
                settings.language,
                settings.numberStyle
              )}
            </div>
            <button
              type="button"
              onClick={() => shiftSeconds(-1)}
              className="w-12 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Scrollable Row of Round Preset Chips */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {timerPresets.map((preset) => {
              const isSelected = selectedPresetId === preset.id;
              return (
                <div
                  key={preset.id}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-extrabold transition ${
                    isSelected
                      ? 'bg-amber-500/20 border-amber-500 text-amber-700 dark:text-amber-300 ring-2 ring-amber-500/40'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectPreset(preset.id, preset.durationMs)
                    }
                    className="tabular-nums"
                  >
                    {formatDigits(
                      preset.label,
                      settings.language,
                      settings.numberStyle
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteTimerPreset(preset.id)}
                    className="text-slate-400 hover:text-rose-500"
                    title={t('deleteBtn')}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleSaveCurrentAsPreset}
              disabled={totalChosenMs <= 0}
              className="shrink-0 min-h-[32px] px-3 py-1 rounded-full bg-slate-900 dark:bg-slate-800 text-white dark:text-amber-400 text-xs font-extrabold disabled:opacity-40"
            >
              {t('timerSavePresetBtn')}
            </button>
          </div>
        </div>

        {/* Optional Label + Sound/Image Pickers for Timer */}
        <div className="space-y-2">
          <input
            type="text"
            dir="auto"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t('timerLabelPlaceholder')}
            className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
          />

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                openSoundPicker(
                  'timer',
                  soundDraft.soundType,
                  soundDraft.soundUri
                )
              }
              className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5 truncate"
            >
              <Music className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">
                {getSoundDisplayName(
                  soundDraft.soundType,
                  soundDraft.soundUri,
                  settings.language
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                openBackgroundPicker(
                  'timer',
                  backgroundDraft.backgroundImageUri
                )
              }
              className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center gap-1.5 truncate"
            >
              <ImageIcon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="truncate">{t('screenBackgroundPicker')}</span>
            </button>
          </div>
        </div>

        {/* Large Rounded Start Button (Disabled when 00:00:00) */}
        <motion.div
          whileTap={
            motionCfg.tier === 'off' || totalChosenMs <= 0
              ? undefined
              : { scale: 0.97 }
          }
        >
          <PrimaryButton
            onClick={handleStart}
            disabled={totalChosenMs <= 0}
            className="w-full rounded-2xl"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t('timerStartBtn')}</span>
          </PrimaryButton>
        </motion.div>
      </DesignCard>
    </div>
  );
};

// =========================================================
// 2. STOPWATCH TAB VIEW (Hundredths, Laps, Best/Worst)
// =========================================================

export const StopwatchTabView: React.FC = () => {
  const {
    settings,
    stopwatch,
    laps,
    startOrStopStopwatch,
    recordStopwatchLap,
    resetStopwatch,
    showToast,
    t,
  } = useApp();

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!stopwatch.running) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 45);
    return () => window.clearInterval(id);
  }, [stopwatch.running]);

  const totalElapsedMs =
    stopwatch.elapsedMs +
    (stopwatch.running && stopwatch.startTimestamp
      ? Math.max(0, nowMs - stopwatch.startTimestamp)
      : 0);

  const formatted = formatStopwatchTime(
    totalElapsedMs,
    settings.language,
    settings.numberStyle
  );

  // Identify best (fastest) and worst (slowest) lap when >= 2 laps exist
  const { bestLapId, worstLapId } = useMemo(() => {
    if (laps.length < 2) return { bestLapId: null, worstLapId: null };
    let minMs = Infinity;
    let maxMs = -Infinity;
    let bestId: string | null = null;
    let worstId: string | null = null;

    for (const l of laps) {
      if (l.lapMs < minMs) {
        minMs = l.lapMs;
        bestId = l.id;
      }
      if (l.lapMs > maxMs) {
        maxMs = l.lapMs;
        worstId = l.id;
      }
    }
    return { bestLapId: bestId, worstLapId: worstId };
  }, [laps]);

  const handleCopyLaps = async () => {
    if (laps.length === 0) return;
    const lines = laps.map((l) => {
      const lapFmt = formatStopwatchTime(
        l.lapMs,
        settings.language,
        settings.numberStyle
      ).full;
      const totFmt = formatStopwatchTime(
        l.totalMs,
        settings.language,
        settings.numberStyle
      ).full;
      return `#${l.index} — ${lapFmt} (${totFmt})`;
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast(t('stopwatchCopiedToast'));
    } catch {
      showToast(t('stopwatchCopiedToast'));
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Big Stopwatch Display Card */}
      <DesignCard className="py-7 px-4 text-center space-y-5">
        <div
          dir="ltr"
          className="inline-flex items-baseline justify-center tabular-nums"
        >
          <span className="text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {formatted.main}
          </span>
          <span className="text-2xl font-extrabold text-amber-500 ms-1">
            .{formatted.hundredths}
          </span>
        </div>

        {/* Control Buttons: Start/Stop + Lap/Reset */}
        <div className="grid grid-cols-2 gap-2.5 max-w-xs mx-auto">
          <button
            type="button"
            onClick={startOrStopStopwatch}
            className={`min-h-[48px] px-4 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 active:scale-95 transition shadow-sm ${
              stopwatch.running
                ? 'bg-rose-500 text-white'
                : 'bg-amber-500 text-slate-950'
            }`}
          >
            {stopwatch.running ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>{t('stopwatchStopBtn')}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>{t('stopwatchStartBtn')}</span>
              </>
            )}
          </button>

          {stopwatch.running ? (
            <SecondaryButton onClick={recordStopwatchLap} className="w-full">
              <Flag className="w-4 h-4 text-amber-500" />
              <span>{t('stopwatchLapBtn')}</span>
            </SecondaryButton>
          ) : (
            <SecondaryButton
              onClick={resetStopwatch}
              className="w-full"
            >
              <RotateCcw className="w-4 h-4 text-slate-500" />
              <span>{t('stopwatchResetBtn')}</span>
            </SecondaryButton>
          )}
        </div>
      </DesignCard>

      {/* Lap List with Best & Worst Highlighted */}
      {laps.length > 0 && (
        <DesignCard className="p-3.5 space-y-2.5">
          <SectionHeader
            title={`${t('stopwatchLapCol')} (${formatDigits(
              laps.length,
              settings.language,
              settings.numberStyle
            )})`}
            action={
              <button
                type="button"
                onClick={handleCopyLaps}
                className="min-h-[34px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5 text-amber-500" />
                <span>{t('stopwatchCopyBtn')}</span>
              </button>
            }
          />

          <div className="grid grid-cols-3 text-[11px] font-extrabold text-slate-400 px-2 pb-1 border-b border-slate-100 dark:border-slate-800">
            <span>{t('stopwatchLapCol')}</span>
            <span className="text-center">{t('stopwatchLapTimeCol')}</span>
            <span className="text-end">{t('stopwatchTotalTimeCol')}</span>
          </div>

          <div className="max-h-[260px] overflow-y-auto space-y-1.5 pr-0.5">
            {laps.map((lap) => {
              const isBest = lap.id === bestLapId;
              const isWorst = lap.id === worstLapId;
              const lapFmt = formatStopwatchTime(
                lap.lapMs,
                settings.language,
                settings.numberStyle
              ).full;
              const totFmt = formatStopwatchTime(
                lap.totalMs,
                settings.language,
                settings.numberStyle
              ).full;

              return (
                <div
                  key={lap.id}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-xl grid grid-cols-3 items-center text-xs font-bold tabular-nums ${
                    isBest
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                      : isWorst
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span>
                      #{formatDigits(lap.index, settings.language, settings.numberStyle)}
                    </span>
                    {isBest && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-emerald-500/20">
                        {t('stopwatchBestBadge')}
                      </span>
                    )}
                    {isWorst && (
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-rose-500/20">
                        {t('stopwatchWorstBadge')}
                      </span>
                    )}
                  </div>
                  <span className="text-center font-extrabold">{lapFmt}</span>
                  <span className="text-end opacity-80">{totFmt}</span>
                </div>
              );
            })}
          </div>
        </DesignCard>
      )}
    </div>
  );
};

// =========================================================
// 3. WORLD CLOCK TAB VIEW (Local Zone First, Digital/Analog)
// =========================================================

const MiniAnalogClock: React.FC<{
  hour24: number;
  minute: number;
  isDaytime: boolean;
}> = ({ hour24, minute, isDaytime }) => {
  const hourAngle = ((hour24 % 12) + minute / 60) * 30;
  const minuteAngle = minute * 6;

  return (
    <svg className="w-11 h-11 shrink-0" viewBox="0 0 44 44">
      <circle
        cx="22"
        cy="22"
        r="19"
        fill={isDaytime ? '#fef3c7' : '#0f172a'}
        stroke={isDaytime ? '#f59e0b' : '#38bdf8'}
        strokeWidth="2.5"
      />
      {/* Hour Hand */}
      <line
        x1="22"
        y1="22"
        x2={22 + 9 * Math.sin((hourAngle * Math.PI) / 180)}
        y2={22 - 9 * Math.cos((hourAngle * Math.PI) / 180)}
        stroke={isDaytime ? '#0f172a' : '#f8fafc'}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Minute Hand */}
      <line
        x1="22"
        y1="22"
        x2={22 + 13 * Math.sin((minuteAngle * Math.PI) / 180)}
        y2={22 - 13 * Math.cos((minuteAngle * Math.PI) / 180)}
        stroke="#f59e0b"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="22" cy="22" r="2" fill="#f59e0b" />
    </svg>
  );
};

export const WorldClockTabView: React.FC = () => {
  const {
    settings,
    cities,
    navigate,
    removeWorldCity,
    reorderWorldCities,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const [displayMode, setDisplayMode] = useState<'digital' | 'analog'>(
    'digital'
  );
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const localZoneId = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, []);

  const localInfo = useMemo(
    () =>
      computeCityTimeInfo(
        localZoneId,
        now,
        settings.language,
        settings.timeFormat,
        settings.numberStyle
      ),
    [
      localZoneId,
      now,
      settings.language,
      settings.timeFormat,
      settings.numberStyle,
    ]
  );

  const moveCity = (index: number, delta: number) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= cities.length) return;
    const ids = cities.map((c) => c.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIdx, 0, moved);
    reorderWorldCities(ids);
  };

  return (
    <div className="space-y-3.5">
      {/* Top Controls: Digital / Analog Switch + Add City "+" */}
      <DesignCard className="p-3 flex items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setDisplayMode('digital')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-extrabold transition ${
              displayMode === 'digital'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-2xs'
                : 'text-slate-500'
            }`}
          >
            {t('worldClockDigitalMode')}
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode('analog')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-extrabold transition ${
              displayMode === 'analog'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-2xs'
                : 'text-slate-500'
            }`}
          >
            {t('worldClockAnalogMode')}
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('city-search')}
          className="min-h-[38px] px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{t('worldClockAddCityBtn')}</span>
        </button>
      </DesignCard>

      {/* Your Own Local Time Zone Card First */}
      <DesignCard className="p-4 border-amber-500/40 bg-amber-500/5 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5">
            {localInfo.isDaytime ? (
              <Sun className="w-4 h-4 text-amber-500 shrink-0" />
            ) : (
              <Moon className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 truncate">
              {t('worldClockLocalBadge')}
            </span>
          </div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
            {localZoneId}
          </h2>
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {localInfo.dayDiffLabel} · {localInfo.utcOffsetLabel}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {displayMode === 'analog' && (
            <MiniAnalogClock
              hour24={localInfo.hour24}
              minute={localInfo.minute}
              isDaytime={localInfo.isDaytime}
            />
          )}
          <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {localInfo.formattedTime}
          </span>
        </div>
      </DesignCard>

      {/* User's Saved World Cities List */}
      {cities.length > 0 && (
        <div className="space-y-2">
          {cities.map((city, idx) => {
            const info = computeCityTimeInfo(
              city.timeZoneId,
              now,
              settings.language,
              settings.timeFormat,
              settings.numberStyle
            );

            return (
              <DesignCard
                key={city.id}
                className="p-3.5 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    {info.isDaytime ? (
                      <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    )}
                    <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                      {isAr ? city.nameAr : city.nameDe}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {info.dayDiffLabel} · {info.diffFromLocalLabel} ·{' '}
                    {info.utcOffsetLabel}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {displayMode === 'analog' && (
                    <MiniAnalogClock
                      hour24={info.hour24}
                      minute={info.minute}
                      isDaytime={info.isDaytime}
                    />
                  )}
                  <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {info.formattedTime}
                  </span>

                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveCity(idx, -1)}
                      className="w-6 h-5 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center disabled:opacity-30"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === cities.length - 1}
                      onClick={() => moveCity(idx, 1)}
                      className="w-6 h-5 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center disabled:opacity-30"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeWorldCity(city.id)}
                    className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </DesignCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
