import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Flame, Globe, Moon, Sun } from 'lucide-react';
import { useApp } from './AppContext';
import {
  formatDigits,
  formatTimeDisplay,
  formatTodayHeaderDate,
  getDayProgressPercent,
} from './dateUtils';
import { getMotionConfig } from './animationSystem';

export const FixedTopBar: React.FC = () => {
  const { settings, navigate, setLanguage, setTheme, t } = useApp();
  const [now, setNow] = useState<Date>(() => new Date());
  const motionCfg = getMotionConfig(settings.motionTier);

  // Refresh every minute while app is open AND immediately on window focus / visibility resume
  useEffect(() => {
    const refreshClock = () => setNow(new Date());
    const interval = window.setInterval(refreshClock, 30000);
    window.addEventListener('focus', refreshClock);
    document.addEventListener('visibilitychange', refreshClock);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshClock);
      document.removeEventListener('visibilitychange', refreshClock);
    };
  }, []);

  const { weekday, dateText, isFriday } = formatTodayHeaderDate(
    now,
    settings.language,
    settings.numberStyle
  );
  const liveClock = formatTimeDisplay(
    now,
    settings.language,
    settings.timeFormat,
    settings.numberStyle
  );
  const progressPercent = getDayProgressPercent(now);
  const formattedPercent = formatDigits(
    `${progressPercent}%`,
    settings.language,
    settings.numberStyle
  );

  const toggleLanguageQuick = () => {
    setLanguage(settings.language === 'ar' ? 'de' : 'ar');
  };

  const toggleThemeQuick = () => {
    setTheme(settings.theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="sticky top-0 z-30 h-[52px] w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex flex-col justify-between">
      <div className="flex-1 px-4 flex items-center justify-between gap-2">
        {/* Zone 1: Brand & Today's Date (with distinct Friday accent) */}
        <button
          type="button"
          onClick={() => navigate('day')}
          className="flex items-center gap-2 min-w-0 text-start group focus:outline-none"
        >
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 dark:bg-amber-400/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={`text-xs font-extrabold truncate ${
                  isFriday
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {weekday}
              </span>
              <span aria-hidden="true" className="text-xs text-slate-400">
                ·
              </span>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate tabular-nums">
                {dateText}
              </span>
            </div>
          </div>
        </button>

        {/* Zone 2: Live Clock button opening Clock Hub + day percent */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => navigate('clock-hub')}
            className="min-h-[38px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-slate-900 dark:text-slate-100 flex items-center gap-1.5 transition active:scale-95"
            title={t('screenClockHub')}
          >
            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="text-xs font-bold tabular-nums whitespace-nowrap">
              {liveClock}
            </span>
            <span aria-hidden="true" className="text-[10px] text-slate-400">
              ·
            </span>
            <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
              {formattedPercent}
            </span>
          </button>

          {/* Zone 3: Quick Language & Theme switches */}
          <button
            type="button"
            onClick={toggleLanguageQuick}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
            aria-label={t('screenSettingsLanguage')}
            title={settings.language === 'ar' ? 'Deutsch' : 'العربية'}
          >
            <Globe className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleThemeQuick}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition"
            aria-label={t('screenSettingsTheme')}
          >
            {settings.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>
        </div>
      </div>

      {/* Thin Day-Progress Bar with smooth directional fill & leading-edge shimmer */}
      <div className="w-full h-1.5 bg-slate-200/90 dark:bg-slate-800 overflow-hidden relative">
        <motion.div
          initial={false}
          animate={{ width: `${progressPercent}%` }}
          transition={
            motionCfg.tier === 'off'
              ? { duration: 0 }
              : { type: 'spring', stiffness: 120, damping: 22 }
          }
          className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 relative"
        >
          {/* Tiny shimmer on the leading edge */}
          {motionCfg.tier !== 'off' && (
            <span className="absolute end-0 top-0 bottom-0 w-4 bg-gradient-to-l from-white/80 to-transparent animate-pulse" />
          )}
        </motion.div>
      </div>
    </header>
  );
};
