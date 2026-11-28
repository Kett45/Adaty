import React, { useMemo } from 'react';
import { Moon, RotateCcw, Sun } from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
} from '../../core/DesignSystem';
import { getOrderedWeekdays } from '../../core/dateUtils';
import { WeekdaySleepWake } from '../../data/models';

export const SettingsSleepScreen: React.FC = () => {
  const { settings, updateSettings, showToast, t } = useApp();
  const isAr = settings.language === 'ar';

  const orderedWeekdays = useMemo(
    () => getOrderedWeekdays(settings.firstDayOfWeek, settings.language),
    [settings.firstDayOfWeek, settings.language]
  );

  const handleDefaultChange = async (field: 'sleep' | 'wake', val: string) => {
    if (field === 'sleep') {
      await updateSettings({ defaultSleepTime: val });
    } else {
      await updateSettings({ defaultWakeTime: val });
    }
  };

  const handleWeekdayChange = async (
    weekdayIdx: number,
    field: 'sleep' | 'wake',
    val: string
  ) => {
    const existing: WeekdaySleepWake = settings.perWeekdaySleep?.[
      weekdayIdx
    ] || {
      sleep: settings.defaultSleepTime || '23:00',
      wake: settings.defaultWakeTime || '06:30',
    };
    const updatedMap: Record<number, WeekdaySleepWake> = {
      ...(settings.perWeekdaySleep || {}),
      [weekdayIdx]: {
        ...existing,
        [field]: val,
      },
    };
    await updateSettings({ perWeekdaySleep: updatedMap });
  };

  const handleApplyDefaultToAllWeekdays = async () => {
    const sleep = settings.defaultSleepTime || '23:00';
    const wake = settings.defaultWakeTime || '06:30';
    const nextMap: Record<number, WeekdaySleepWake> = {};
    for (let i = 0; i < 7; i++) {
      nextMap[i] = { sleep, wake };
    }
    await updateSettings({ perWeekdaySleep: nextMap });
    showToast(t('savedToast'));
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenSettingsSleep')}
        subtitle={t('smallPhoneVerified')}
      />

      {/* Default Sleep & Wake Times */}
      <DesignCard className="space-y-3.5">
        <SectionHeader
          title={
            isAr
              ? 'مواعيد النوم والاستيقاظ الافتراضية'
              : 'Standard Schlaf- & Wachzeiten'
          }
          subtitle={
            isAr
              ? 'تستخدم لتظليل شريط اليوم باللون الداكن ومنع الإزعاج وقت النوم'
              : 'Für die dunkle Schattierung der Tages-Zeitleiste und Ruhezeiten'
          }
        />

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Moon className="w-3.5 h-3.5 text-amber-500" />
              <span>{isAr ? 'وقت النوم' : 'Schlafenszeit'}</span>
            </span>
            <input
              type="time"
              value={settings.defaultSleepTime}
              onChange={(e) => handleDefaultChange('sleep', e.target.value)}
              className="mt-1.5 w-full min-h-[46px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold tabular-nums"
            />
          </label>

          <label className="block">
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              <span>{isAr ? 'وقت الاستيقاظ' : 'Weckzeit'}</span>
            </span>
            <input
              type="time"
              value={settings.defaultWakeTime}
              onChange={(e) => handleDefaultChange('wake', e.target.value)}
              className="mt-1.5 w-full min-h-[46px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold tabular-nums"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={handleApplyDefaultToAllWeekdays}
          className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>
            {isAr
              ? 'تطبيق الموعد الافتراضي على كل أيام الأسبوع'
              : 'Standardzeit auf alle Wochentage anwenden'}
          </span>
        </button>
      </DesignCard>

      {/* Per-Weekday Custom Sleep & Wake Hours */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={
            isAr
              ? 'تخصيص ساعات النوم لكل يوم في الأسبوع'
              : 'Individuelle Schlafzeiten pro Wochentag'
          }
          subtitle={
            isAr
              ? 'يمكنك تغيير وقت النوم والاستيقاظ ليوم الجمعة أو الإجازات'
              : 'Unterschiedliche Zeiten z. B. für Freitag oder Wochenende'
          }
        />

        <div className="space-y-2">
          {orderedWeekdays.map((wd) => {
            const pair = settings.perWeekdaySleep?.[wd.index] || {
              sleep: settings.defaultSleepTime || '23:00',
              wake: settings.defaultWakeTime || '06:30',
            };
            return (
              <div
                key={wd.index}
                className={`rounded-2xl border p-2.5 flex items-center justify-between gap-2 ${
                  wd.isFriday
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <span
                  className={`text-xs font-extrabold min-w-[64px] truncate ${
                    wd.isFriday
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {wd.full}
                </span>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1">
                    <Moon className="w-3 h-3 text-slate-400 shrink-0" />
                    <input
                      type="time"
                      value={pair.sleep}
                      onChange={(e) =>
                        handleWeekdayChange(wd.index, 'sleep', e.target.value)
                      }
                      className="min-h-[36px] px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <Sun className="w-3 h-3 text-amber-500 shrink-0" />
                    <input
                      type="time"
                      value={pair.wake}
                      onChange={(e) =>
                        handleWeekdayChange(wd.index, 'wake', e.target.value)
                      }
                      className="min-h-[36px] px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </DesignCard>
    </div>
  );
};
