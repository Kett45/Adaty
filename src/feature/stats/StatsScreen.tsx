import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flame,
  Mic,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
} from '../../core/DesignSystem';
import { formatDigits, toISODate } from '../../core/dateUtils';
import {
  formatPeriodKeyLabel,
  getMonthKeyFromISO,
  shiftMonthKey,
} from '../../core/goalNoteUtils';
import { computeMonthlyStatsReport } from './statsEngine';
import { AnimatedMascotAvatar } from '../streak/FlameMascotComponents';

const MiniProgressRing: React.FC<{
  percent: number;
  label: string;
  sublabel: string;
  colorClass?: string;
  onClick?: () => void;
}> = ({
  percent,
  label,
  sublabel,
  colorClass = 'text-amber-500',
  onClick,
}) => {
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, percent)) / 100) * c;

  return (
    <button
      type="button"
      onClick={onClick}
      className="p-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800 flex flex-col items-center justify-center gap-1 active:scale-95 transition"
    >
      <div className="relative w-11 h-11 flex items-center justify-center">
        <svg className="w-11 h-11 -rotate-90" viewBox="0 0 44 44">
          <circle
            cx="22"
            cy="22"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            className="text-slate-200 dark:text-slate-700"
          />
          <circle
            cx="22"
            cy="22"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className={colorClass}
          />
        </svg>
        <span className="absolute text-[10px] font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
          {sublabel}
        </span>
      </div>
      <span className="text-[10px] font-extrabold text-slate-700 dark:text-slate-300 truncate max-w-full">
        {label}
      </span>
    </button>
  );
};

export const StatsScreen: React.FC = () => {
  const {
    settings,
    habits,
    slots,
    dayEntries,
    dayNotes,
    notes,
    voiceNotes,
    goals,
    selectedDate,
    navigate,
    openDayScreen,
    openWeekScreen,
    copyMonthSetupToMonth,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const todayISO = toISODate(new Date());
  const [monthKey, setMonthKey] = useState<string>(() =>
    getMonthKeyFromISO(selectedDate)
  );

  const report = useMemo(
    () =>
      computeMonthlyStatsReport({
        monthKey,
        habits,
        slots,
        dayEntries,
        dayNotes,
        notes,
        voiceNotes,
        goals,
        firstDayOfWeek: settings.firstDayOfWeek,
        language: settings.language,
        numberStyle: settings.numberStyle,
        todayISO,
      }),
    [
      monthKey,
      habits,
      slots,
      dayEntries,
      dayNotes,
      notes,
      voiceNotes,
      goals,
      settings.firstDayOfWeek,
      settings.language,
      settings.numberStyle,
      todayISO,
    ]
  );

  const prevMonthKey = useMemo(() => shiftMonthKey(monthKey, -1), [monthKey]);

  const handleCopyPreviousMonth = async () => {
    const res = await copyMonthSetupToMonth(prevMonthKey, monthKey);
    showToast(
      isAr
        ? `تم نسخ وتفعيل ${formatDigits(
            res.copiedHabits,
            settings.language,
            settings.numberStyle
          )} عادات و ${formatDigits(
            res.copiedGoals,
            settings.language,
            settings.numberStyle
          )} أهداف من الشهر السابق ✅`
        : `${res.copiedHabits} Gewohnheiten & ${res.copiedGoals} Ziele aus dem Vormonat übernommen ✅`
    );
  };

  const conclusions = isAr ? report.conclusionsAr : report.conclusionsDe;

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenStats')}
        subtitle={
          report.isCurrentMonthSoFar
            ? isAr
              ? 'إحصائيات الشهر الحالي (حتى الآن)'
              : 'Aktueller Monat (bisher)'
            : t('smallPhoneVerified')
        }
        rightSlot={
          <button
            type="button"
            onClick={() => navigate('month-in-review')}
            className="min-h-[42px] px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'قصة الشهر' : 'Monats-Story'}</span>
          </button>
        }
      />

      {/* Block 1: Month Switcher + Summary KPIs + Copy Last Month Setup */}
      <DesignCard className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMonthKey(shiftMonthKey(monthKey, -1))}
            className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
            aria-label="Previous month"
          >
            {isAr ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>

          <div className="text-center">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {formatPeriodKeyLabel(
                'month',
                monthKey,
                settings.language,
                settings.numberStyle
              )}
            </h2>
            <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
              {isAr
                ? `أيام مسجلة: ${formatDigits(
                    report.recordedDaysCount,
                    settings.language,
                    settings.numberStyle
                  )}`
                : `Erfasste Tage: ${formatDigits(
                    report.recordedDaysCount,
                    settings.language,
                    settings.numberStyle
                  )}`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMonthKey(shiftMonthKey(monthKey, 1))}
            className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
            aria-label="Next month"
          >
            {isAr ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* 4 Key KPI Tiles */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="p-2 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <p className="text-xs font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
              {formatDigits(
                `${report.overallPercent}%`,
                settings.language,
                settings.numberStyle
              )}
            </p>
            <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
              {isAr ? 'الإنجاز' : 'Quote'}
            </p>
          </div>

          <div className="p-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
            <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatDigits(
                report.perfectDaysCount,
                settings.language,
                settings.numberStyle
              )}
            </p>
            <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
              {isAr ? 'أيام مثالية' : 'Perfekt'}
            </p>
          </div>

          <div className="p-2 rounded-2xl bg-orange-500/10 border border-orange-500/30">
            <p className="text-xs font-extrabold text-orange-600 dark:text-orange-400 tabular-nums">
              {formatDigits(
                report.longestStreakOverall,
                settings.language,
                settings.numberStyle
              )}
            </p>
            <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
              {isAr ? 'أطول شعلة' : 'Serie'}
            </p>
          </div>

          <div className="p-2 rounded-2xl bg-sky-500/10 border border-sky-500/30">
            <p className="text-xs font-extrabold text-sky-600 dark:text-sky-400 tabular-nums">
              {formatDigits(
                `${report.averagePaperScore2To18}/18`,
                settings.language,
                settings.numberStyle
              )}
            </p>
            <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
              {isAr ? 'مقياس الورقة' : 'Skala 2-18'}
            </p>
          </div>
        </div>

        {/* Copy Previous Month's Habits, Slots & Goals Button */}
        <button
          type="button"
          onClick={handleCopyPreviousMonth}
          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 active:scale-[0.99] transition"
        >
          <Copy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="truncate">
            {isAr
              ? 'نسخ عادات وفترات وأهداف الشهر السابق لهذا الشهر'
              : 'Gewohnheiten, Zeiten & Ziele aus dem Vormonat kopieren'}
          </span>
        </button>
      </DesignCard>

      {/* Block 2: Plain-Language Conclusions (or Honest Thin-Data Message) */}
      <DesignCard className="space-y-2.5">
        <div className="flex items-center gap-2.5">
          <AnimatedMascotAvatar
            level={
              !report.hasEnoughData
                ? 'ember'
                : report.overallPercent >= 75
                ? 'legendary'
                : 'normal'
            }
            mood={
              !report.hasEnoughData
                ? 'sleepy'
                : report.overallPercent >= 75
                ? 'proud'
                : 'happy'
            }
            isFrozen={false}
            motionTier={settings.motionTier}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {isAr
                ? 'خلاصة الشهر (بدون ذكاء اصطناعي)'
                : 'Monatsfazit (100% lokal ohne KI)'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {report.hasEnoughData
                ? isAr
                  ? 'استنتاجات مبنية على أرقامك المسجلة'
                  : 'Auf Basis deiner erfassten Tage'
                : isAr
                ? 'بيانات قليلة حتى الآن'
                : 'Noch wenige Daten vorhanden'}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          {conclusions.map((line, idx) => (
            <div
              key={idx}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-2"
            >
              <span className="text-amber-500 font-extrabold">•</span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </DesignCard>

      {/* Block 3: Monthly Score Chart (Replaces the Paper Sheet's 2–18 Scale) */}
      <DesignCard className="space-y-2.5">
        <SectionHeader
          title={
            isAr
              ? 'الرسم البياني الشهري (مقياس الورقة ٢–١٨)'
              : 'Monats-Punktediagramm (Papier-Skala 2–18)'
          }
          subtitle={
            isAr
              ? 'اضغط على أي يوم (خصوصاً الأيام الضعيفة) لفتح ملاحظاته وتسجيلاته'
              : 'Tippe auf einen Tag, um Notizen & Sprachaufnahmen zu öffnen'
          }
        />

        <div className="relative pt-2 pb-1">
          {/* Y-axis scale lines (18, 10, 2) */}
          <div className="flex items-end gap-1 h-28 border-b border-slate-200 dark:border-slate-800 px-0.5 overflow-x-auto">
            {report.dailyPoints.map((pt) => {
              const barHeightPct = pt.isFuture
                ? 8
                : pt.scheduledCount === 0
                ? 8
                : Math.max(12, pt.percent);

              const barColor = pt.isFuture
                ? 'bg-slate-200 dark:bg-slate-800'
                : pt.state === 'good'
                ? 'bg-emerald-500'
                : pt.state === 'mixed'
                ? 'bg-amber-500'
                : pt.state === 'bad'
                ? 'bg-rose-500'
                : 'bg-slate-300 dark:bg-slate-700';

              return (
                <button
                  key={pt.dateISO}
                  type="button"
                  onClick={() => openDayScreen(pt.dateISO)}
                  className="flex-1 min-w-[14px] h-full flex flex-col items-center justify-end gap-1 group focus:outline-none"
                  title={`${pt.dateISO}: ${pt.score2To18}/18 (${pt.percent}%)`}
                >
                  {pt.hasNoteOrVoice && (
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                  )}
                  <div
                    className={`w-full rounded-t-md transition-all group-hover:opacity-80 ${barColor}`}
                    style={{ height: `${barHeightPct}%` }}
                  />
                  <span
                    className={`text-[9px] font-extrabold tabular-nums leading-none ${
                      pt.isFriday
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {formatDigits(
                      pt.dayNumber,
                      settings.language,
                      settings.numberStyle
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 pt-2">
            <span>
              {isAr
                ? '🟢 ممتاز (١٤–١٨) · 🟡 متوسط (٨–١٣) · 🔴 ضعيف (٢–٧)'
                : '🟢 Gut (14–18) · 🟡 Mittel (8–13) · 🔴 Schwach (2–7)'}
            </span>
            <span className="text-sky-500">
              {isAr ? '🔵 به ملاحظة/صوت' : '🔵 Mit Notiz/Audio'}
            </span>
          </div>
        </div>

        {/* Best & Worst Days Quick Jump List */}
        {(report.bestDays.length > 0 || report.worstDays.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {report.bestDays.length > 0 && (
              <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5">
                <p className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{isAr ? 'أفضل الأيام' : 'Beste Tage'}</span>
                </p>
                <div className="flex flex-wrap gap-1">
                  {report.bestDays.map((d) => (
                    <button
                      key={d.dateISO}
                      type="button"
                      onClick={() => openDayScreen(d.dateISO)}
                      className="px-2 py-1 rounded-xl bg-white dark:bg-slate-900 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 tabular-nums"
                    >
                      {formatDigits(
                        `${d.dayNumber} (${d.percent}%)`,
                        settings.language,
                        settings.numberStyle
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {report.worstDays.length > 0 && (
              <div className="p-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1.5">
                <p className="text-xs font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>
                    {isAr
                      ? 'أيام ضعيفة (اضغط لعرض ملاحظاتها وصوتها)'
                      : 'Schwache Tage (Tippen für Notizen & Audio)'}
                  </span>
                </p>
                <div className="flex flex-wrap gap-1">
                  {report.worstDays.map((d) => (
                    <button
                      key={d.dateISO}
                      type="button"
                      onClick={() => openDayScreen(d.dateISO)}
                      className="px-2 py-1 rounded-xl bg-white dark:bg-slate-900 text-[11px] font-extrabold text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1 tabular-nums"
                    >
                      <span>
                        {formatDigits(
                          `${d.dayNumber} (${d.percent}%)`,
                          settings.language,
                          settings.numberStyle
                        )}
                      </span>
                      {d.hasNoteOrVoice && (
                        <Mic className="w-3 h-3 text-sky-500" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DesignCard>

      {/* Block 4: Goal Completion Rings (Per Month & Per Week) */}
      <DesignCard className="space-y-2.5">
        <SectionHeader
          title={
            isAr
              ? 'حلقات إنجاز الأهداف (الشهر والأسابيع)'
              : 'Ziel-Erfolgsringe (Monat & Wochen)'
          }
          subtitle={
            isAr
              ? 'اضغط على أي أسبوع لفتح شاشة ذلك الأسبوع وأهدافه'
              : 'Tippe auf eine Woche, um deren Wochenziele zu öffnen'
          }
        />

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          <MiniProgressRing
            percent={report.monthGoalsPercent}
            label={isAr ? 'أهداف الشهر' : 'Monatsziele'}
            sublabel={formatDigits(
              `${report.monthGoalsDone}/${report.monthGoalsTotal}`,
              settings.language,
              settings.numberStyle
            )}
            colorClass="text-emerald-500"
            onClick={() => navigate('goals-list')}
          />

          {report.weekRings.map((wk) => (
            <MiniProgressRing
              key={wk.weekKey}
              percent={wk.totalGoals > 0 ? wk.percent : wk.avgHabitPercent}
              label={
                isAr
                  ? `أسبوع ${formatDigits(
                      wk.weekNumber,
                      settings.language,
                      settings.numberStyle
                    )}`
                  : `KW ${formatDigits(
                      wk.weekNumber,
                      settings.language,
                      settings.numberStyle
                    )}`
              }
              sublabel={
                wk.totalGoals > 0
                  ? formatDigits(
                      `${wk.doneGoals}/${wk.totalGoals}`,
                      settings.language,
                      settings.numberStyle
                    )
                  : formatDigits(
                      `${wk.avgHabitPercent}%`,
                      settings.language,
                      settings.numberStyle
                    )
              }
              colorClass="text-amber-500"
              onClick={() => openWeekScreen(wk.startDateISO)}
            />
          ))}
        </div>
      </DesignCard>

      {/* Block 5: Best & Worst Habits & Streaks */}
      <DesignCard className="space-y-2.5">
        <SectionHeader
          title={
            isAr
              ? 'ترتيب العادات والسلاسل (الأقوى والأضعف)'
              : 'Gewohnheiten & Serien (Beste & Schwächste)'
          }
        />

        {report.habitStats.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-2">
            {isAr
              ? 'لا توجد عادات مجدولة في هذا الشهر بعد.'
              : 'Noch keine geplanten Gewohnheiten in diesem Monat.'}
          </p>
        ) : (
          <div className="space-y-2">
            {report.habitStats.map((hs, idx) => {
              const isBest = idx === 0 && hs.percent > 0;
              const isWorst =
                report.habitStats.length > 1 &&
                idx === report.habitStats.length - 1 &&
                hs.percent < 70;

              return (
                <div
                  key={hs.habitId}
                  className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isBest && (
                        <Award className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                      {isWorst && (
                        <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                      )}
                      <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {hs.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {hs.longestStreak >= 3 && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-extrabold tabular-nums">
                          <Flame className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {formatDigits(
                            hs.longestStreak,
                            settings.language,
                            settings.numberStyle
                          )}
                        </span>
                      )}
                      <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 tabular-nums">
                        {formatDigits(
                          `${hs.completedDays}/${hs.scheduledDays} (${hs.percent}%)`,
                          settings.language,
                          settings.numberStyle
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        hs.percent >= 75
                          ? 'bg-emerald-500'
                          : hs.percent >= 40
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${hs.percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DesignCard>

      {/* Block 6: Weekday Patterns & Weak Periods (Slots) */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={
            isAr
              ? 'أنماط أيام الأسبوع والفترات الزمنية'
              : 'Wochentags-Muster & Tageszeiten'
          }
        />

        {/* Weekday 7 bars */}
        <div className="grid grid-cols-7 gap-1.5 text-center">
          {report.weekdayPatterns.map((wd) => (
            <div
              key={wd.weekdayIndex}
              className={`p-1.5 rounded-xl border ${
                wd.isFriday
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-800'
              }`}
            >
              <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate">
                {wd.shortName}
              </p>
              <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {formatDigits(
                  `${wd.percent}%`,
                  settings.language,
                  settings.numberStyle
                )}
              </p>
            </div>
          ))}
        </div>

        {/* Slots completion breakdown */}
        <div className="space-y-1.5 pt-1">
          {report.slotPatterns.map((sp) => {
            const isWeakest =
              report.weakestSlot?.slotId === sp.slotId && sp.percent < 75;
            return (
              <div
                key={sp.slotId}
                className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                  isWeakest
                    ? 'bg-rose-500/10 border-rose-500/30'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                    {isAr ? sp.nameAr : sp.nameDe}
                  </span>
                  {isWeakest && (
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-rose-500/20 text-rose-700 dark:text-rose-300">
                      {isAr ? 'أضعف فترة' : 'Schwächste Zeit'}
                    </span>
                  )}
                </div>

                <span className="text-xs font-extrabold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                  {formatDigits(
                    `${sp.percent}%`,
                    settings.language,
                    settings.numberStyle
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </DesignCard>
    </div>
  );
};
