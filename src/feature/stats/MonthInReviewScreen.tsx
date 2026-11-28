import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Palette,
  Share2,
  Target,
  Trophy,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SecondaryButton,
} from '../../core/DesignSystem';
import { formatDigits, toISODate } from '../../core/dateUtils';
import {
  formatPeriodKeyLabel,
  getMonthKeyFromISO,
  shiftMonthKey,
} from '../../core/goalNoteUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { computeMonthlyStatsReport } from './statsEngine';
import { AnimatedMascotAvatar } from '../streak/FlameMascotComponents';

type StoryCardStyle = 'golden' | 'midnight' | 'emerald';

const CARD_STYLE_META: Record<
  StoryCardStyle,
  {
    nameAr: string;
    nameDe: string;
    darkBg: string;
    lightBg: string;
    canvasDarkGrad: [string, string];
    canvasLightGrad: [string, string];
    accentHex: string;
  }
> = {
  golden: {
    nameAr: 'ذهبي دافئ',
    nameDe: 'Warmes Gold',
    darkBg:
      'bg-gradient-to-br from-slate-900 via-amber-950/60 to-slate-950 border-amber-500/40 text-white',
    lightBg:
      'bg-gradient-to-br from-amber-50 via-white to-orange-50 border-amber-400/60 text-slate-900',
    canvasDarkGrad: ['#0f172a', '#451a03'],
    canvasLightGrad: ['#fffbeb', '#ffedd5'],
    accentHex: '#f59e0b',
  },
  midnight: {
    nameAr: 'سماء الليل',
    nameDe: 'Mitternacht',
    darkBg:
      'bg-gradient-to-br from-slate-950 via-indigo-950/70 to-slate-900 border-indigo-400/40 text-white',
    lightBg:
      'bg-gradient-to-br from-sky-50 via-white to-indigo-50 border-sky-400/60 text-slate-900',
    canvasDarkGrad: ['#020617', '#1e1b4b'],
    canvasLightGrad: ['#f0f9ff', '#e0e7ff'],
    accentHex: '#38bdf8',
  },
  emerald: {
    nameAr: 'زمردي هادئ',
    nameDe: 'Smaragd',
    darkBg:
      'bg-gradient-to-br from-slate-900 via-emerald-950/60 to-slate-950 border-emerald-500/40 text-white',
    lightBg:
      'bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-emerald-400/60 text-slate-900',
    canvasDarkGrad: ['#0f172a', '#064e3b'],
    canvasLightGrad: ['#ecfdf5', '#ccfbf1'],
    accentHex: '#10b981',
  },
};

export const MonthInReviewScreen: React.FC = () => {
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
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);
  const todayISO = toISODate(new Date());

  const [monthKey, setMonthKey] = useState<string>(() =>
    getMonthKeyFromISO(selectedDate)
  );
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [cardStyle, setCardStyle] = useState<StoryCardStyle>('golden');
  const [cardThemeMode, setCardThemeMode] = useState<'dark' | 'light'>(
    settings.theme === 'light' ? 'light' : 'dark'
  );
  const [hidePrivateNames, setHidePrivateNames] = useState<boolean>(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState<boolean>(false);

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

  const monthLabel = useMemo(
    () =>
      formatPeriodKeyLabel(
        'month',
        monthKey,
        settings.language,
        settings.numberStyle
      ),
    [monthKey, settings.language, settings.numberStyle]
  );

  const bestHabitDisplay = useMemo(() => {
    if (!report.bestHabit) {
      return isAr ? 'لا توجد بيانات بعد' : 'Noch keine Daten';
    }
    if (hidePrivateNames) {
      return isAr ? 'عادة خاصة ★' : 'Private Gewohnheit ★';
    }
    return report.bestHabit.name.length > 26
      ? `${report.bestHabit.name.slice(0, 26)}…`
      : report.bestHabit.name;
  }, [report.bestHabit, hidePrivateNames, isAr]);

  const friendlySentence = useMemo(() => {
    if (!report.hasEnoughData) {
      return isAr
        ? 'بداية رحلة جديدة! كل خطوة صغيرة بتصنع فرق كبير.'
        : 'Ein neuer Anfang! Jeder kleine Schritt zählt.';
    }
    if (report.overallPercent >= 80) {
      return isAr
        ? 'شهر أسطوري! التزامك واستمرارك يستحقون الاحتفال.'
        : 'Ein legendärer Monat! Deine Ausdauer ist beeindruckend.';
    }
    if (report.overallPercent >= 50) {
      return isAr
        ? 'تقدم جميل وثابت! استمر وشعلتك هتكبر أكتر.'
        : 'Starker Fortschritt! Bleib dran, deine Flamme wächst.';
    }
    return isAr
      ? 'كل يوم فرصة جديدة للبداية، وشعلول معاك خطوة بخطوة!'
      : 'Jeder Tag ist eine neue Chance — Funki begleitet dich!';
  }, [report.hasEnoughData, report.overallPercent, isAr]);

  const styleMeta = CARD_STYLE_META[cardStyle];
  const cardSurfaceClass =
    cardThemeMode === 'dark' ? styleMeta.darkBg : styleMeta.lightBg;

  const totalSlides = 5;

  const goSlide = (delta: number) => {
    setSlideIdx((prev) =>
      Math.max(0, Math.min(totalSlides - 1, prev + delta))
    );
  };

  const generateSharePngBlob = async (): Promise<Blob | null> => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const isDarkCard = cardThemeMode === 'dark';
    const [c1, c2] = isDarkCard
      ? styleMeta.canvasDarkGrad
      : styleMeta.canvasLightGrad;

    const grad = ctx.createLinearGradient(0, 0, 900, 1120);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 1120);

    // Subtle border frame
    ctx.strokeStyle = styleMeta.accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(32, 32, 836, 1056);

    ctx.textAlign = 'center';
    ctx.fillStyle = styleMeta.accentHex;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(
      isAr ? 'عاداتي · ملخص الشهر' : 'Adaty · Monatsrückblick',
      450,
      110
    );

    ctx.fillStyle = isDarkCard ? '#ffffff' : '#0f172a';
    ctx.font = 'bold 54px sans-serif';
    const titleWithSoFar = report.isCurrentMonthSoFar
      ? `${monthLabel} (${isAr ? 'حتى الآن' : 'bisher'})`
      : monthLabel;
    ctx.fillText(titleWithSoFar, 450, 185);

    // Big Completion Circle
    ctx.beginPath();
    ctx.arc(450, 350, 110, 0, Math.PI * 2);
    ctx.strokeStyle = isDarkCard
      ? 'rgba(255,255,255,0.14)'
      : 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 18;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
      450,
      350,
      110,
      -Math.PI / 2,
      -Math.PI / 2 + (Math.PI * 2 * report.overallPercent) / 100
    );
    ctx.strokeStyle = styleMeta.accentHex;
    ctx.lineWidth = 18;
    ctx.stroke();

    ctx.fillStyle = isDarkCard ? '#ffffff' : '#0f172a';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(
      formatDigits(
        `${report.overallPercent}%`,
        settings.language,
        settings.numberStyle
      ),
      450,
      368
    );

    // 4 Stat Boxes
    const boxes = [
      {
        title: isAr ? 'أيام مثالية (١٠٠٪)' : 'Perfekte Tage',
        val: formatDigits(
          report.perfectDaysCount,
          settings.language,
          settings.numberStyle
        ),
      },
      {
        title: isAr ? 'أطول شعلة متتالية' : 'Längste Serie',
        val: `${formatDigits(
          report.longestStreakOverall,
          settings.language,
          settings.numberStyle
        )} 🔥`,
      },
      {
        title: isAr ? 'الأهداف المنجزة' : 'Ziele erreicht',
        val: formatDigits(
          `${report.monthGoalsDone}/${report.monthGoalsTotal}`,
          settings.language,
          settings.numberStyle
        ),
      },
      {
        title: isAr ? 'أفضل أسبوع' : 'Beste Woche',
        val: report.bestWeek
          ? isAr
            ? `أسبوع ${formatDigits(
                report.bestWeek.weekNumber,
                settings.language,
                settings.numberStyle
              )}`
            : `KW ${formatDigits(
                report.bestWeek.weekNumber,
                settings.language,
                settings.numberStyle
              )}`
          : '-',
      },
    ];

    boxes.forEach((b, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = col === 0 ? 80 : 470;
      const by = 520 + row * 155;

      ctx.fillStyle = isDarkCard
        ? 'rgba(255,255,255,0.07)'
        : 'rgba(15,23,42,0.06)';
      ctx.fillRect(bx, by, 350, 130);

      ctx.fillStyle = isDarkCard ? '#94a3b8' : '#475569';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(b.title, bx + 175, by + 48);

      ctx.fillStyle = isDarkCard ? '#ffffff' : '#0f172a';
      ctx.font = 'bold 38px sans-serif';
      ctx.fillText(b.val, bx + 175, by + 100);
    });

    // Best Habit row
    ctx.fillStyle = isDarkCard
      ? 'rgba(245,158,11,0.16)'
      : 'rgba(245,158,11,0.18)';
    ctx.fillRect(80, 845, 740, 105);

    ctx.fillStyle = styleMeta.accentHex;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(
      isAr ? 'أقوى عادة في الشهر' : 'Beste Gewohnheit des Monats',
      450,
      885
    );

    ctx.fillStyle = isDarkCard ? '#ffffff' : '#0f172a';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText(bestHabitDisplay, 450, 928);

    // Friendly sentence footer
    ctx.fillStyle = isDarkCard ? '#cbd5e1' : '#334155';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(friendlySentence, 450, 1020);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 0.92);
    });
  };

  const handleShareOrDownloadCard = async (mode: 'share' | 'download') => {
    setIsGeneratingImage(true);
    try {
      const blob = await generateSharePngBlob();
      if (!blob) {
        showToast(
          isAr ? 'تعذر إنشاء الصورة' : 'Bild konnte nicht erstellt werden'
        );
        return;
      }

      const fileName = `adaty_review_${monthKey}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      if (
        mode === 'share' &&
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: isAr ? `ملخص شهري - ${monthLabel}` : `Monatsrückblick - ${monthLabel}`,
          text: friendlySentence,
          files: [file],
        });
        showToast(isAr ? 'تمت مشاركة بطاقة الشهر ✅' : 'Monatskarte geteilt ✅');
        return;
      }

      // Fallback or direct download
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(
        isAr
          ? 'تم حفظ صورة ملخص الشهر على جهازك ✅'
          : 'Monatsrückblick-Bild gespeichert ✅'
      );
    } catch {
      // User cancelled share sheet
    } finally {
      setIsGeneratingImage(false);
    }
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenMonthInReview')}
        subtitle={
          report.isCurrentMonthSoFar
            ? isAr
              ? `${monthLabel} (حتى الآن)`
              : `${monthLabel} (bisher)`
            : monthLabel
        }
      />

      {/* Month Picker Bar */}
      <DesignCard className="p-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setMonthKey(shiftMonthKey(monthKey, -1));
            setSlideIdx(0);
          }}
          className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
        >
          {isAr ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
            {monthLabel}
          </span>
          {report.isCurrentMonthSoFar && (
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
              {isAr ? 'حتى الآن' : 'Bisher'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setMonthKey(shiftMonthKey(monthKey, 1));
            setSlideIdx(0);
          }}
          className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center active:scale-95 transition"
        >
          {isAr ? (
            <ChevronLeft className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </button>
      </DesignCard>

      {/* Story Card Viewer (Swipeable / Tappable 5 Slides) */}
      <div
        className={`rounded-3xl border-2 p-4 space-y-4 shadow-xl transition-colors relative overflow-hidden ${cardSurfaceClass}`}
      >
        {/* Top Story Segmented Progress Bars */}
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: totalSlides }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSlideIdx(idx)}
              className="h-1.5 rounded-full overflow-hidden bg-current/20"
              aria-label={`Slide ${idx + 1}`}
            >
              <div
                className={`h-full rounded-full transition-all ${
                  idx <= slideIdx ? 'w-full bg-amber-400' : 'w-0'
                }`}
              />
            </button>
          ))}
        </div>

        {/* Slide Content Area */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${monthKey}_${slideIdx}_${hidePrivateNames}`}
            initial={
              motionCfg.tier === 'off'
                ? { opacity: 1 }
                : { opacity: 0, y: 10, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={motionCfg.springTransition}
            className="min-h-[250px] flex flex-col items-center justify-center text-center space-y-3 py-2"
          >
            {slideIdx === 0 && (
              <>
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
                      : report.overallPercent >= 80
                      ? 'celebrating'
                      : report.overallPercent >= 50
                      ? 'proud'
                      : 'happy'
                  }
                  isFrozen={false}
                  motionTier={settings.motionTier}
                  size="lg"
                />
                <div className="space-y-1">
                  <p className="text-xs font-extrabold uppercase tracking-wider opacity-75">
                    {monthLabel}{' '}
                    {report.isCurrentMonthSoFar
                      ? isAr
                        ? '· حتى الآن'
                        : '· Bisher'
                      : ''}
                  </p>
                  <h2 className="text-3xl font-extrabold tabular-nums text-amber-400">
                    {formatDigits(
                      `${report.overallPercent}%`,
                      settings.language,
                      settings.numberStyle
                    )}
                  </h2>
                  <p className="text-xs font-bold opacity-90">
                    {isAr
                      ? `${formatDigits(
                          report.perfectDaysCount,
                          settings.language,
                          settings.numberStyle
                        )} أيام مثالية بالعلامة الكاملة`
                      : `${formatDigits(
                          report.perfectDaysCount,
                          settings.language,
                          settings.numberStyle
                        )} perfekte Tage (100%)`}
                  </p>
                </div>
                <p className="text-xs font-bold max-w-xs leading-relaxed opacity-90 px-2">
                  {friendlySentence}
                </p>
              </>
            )}

            {slideIdx === 1 && (
              <>
                <div className="w-14 h-14 rounded-3xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400">
                  <Flame className="w-8 h-8 fill-amber-400" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold opacity-75">
                    {isAr
                      ? 'أقوى عادة وأطول سلسلة'
                      : 'Beste Gewohnheit & Längste Serie'}
                  </p>
                  <h3 className="text-lg font-extrabold px-2">
                    {bestHabitDisplay}
                  </h3>
                  {report.bestHabit && (
                    <p className="text-xs font-extrabold text-amber-400 tabular-nums">
                      {formatDigits(
                        `${report.bestHabit.percent}%`,
                        settings.language,
                        settings.numberStyle
                      )}{' '}
                      ·{' '}
                      {isAr
                        ? `أطول شعلة: ${formatDigits(
                            report.longestStreakOverall,
                            settings.language,
                            settings.numberStyle
                          )} يوم 🔥`
                        : `Längste Serie: ${formatDigits(
                            report.longestStreakOverall,
                            settings.language,
                            settings.numberStyle
                          )} Tage 🔥`}
                    </p>
                  )}
                </div>
              </>
            )}

            {slideIdx === 2 && (
              <>
                <div className="w-14 h-14 rounded-3xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-400">
                  <Target className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold opacity-75">
                    {isAr
                      ? 'الأهداف المنجزة وأفضل أسبوع'
                      : 'Erreichte Ziele & Beste Woche'}
                  </p>
                  <h3 className="text-2xl font-extrabold tabular-nums text-emerald-400">
                    {formatDigits(
                      `${report.monthGoalsDone}/${report.monthGoalsTotal}`,
                      settings.language,
                      settings.numberStyle
                    )}
                  </h3>
                  <p className="text-xs font-bold opacity-90">
                    {report.bestWeek
                      ? isAr
                        ? `أفضل أسبوع في الشهر: أسبوع ${formatDigits(
                            report.bestWeek.weekNumber,
                            settings.language,
                            settings.numberStyle
                          )} (${formatDigits(
                            report.bestWeek.avgHabitPercent,
                            settings.language,
                            settings.numberStyle
                          )}٪)`
                        : `Beste Woche: KW ${formatDigits(
                            report.bestWeek.weekNumber,
                            settings.language,
                            settings.numberStyle
                          )} (${formatDigits(
                            report.bestWeek.avgHabitPercent,
                            settings.language,
                            settings.numberStyle
                          )}%)`
                      : isAr
                      ? 'أضف أهدافاً شهرية لتتبعها هنا'
                      : 'Füge Monatsziele hinzu'}
                  </p>
                </div>
              </>
            )}

            {slideIdx === 3 && (
              <>
                <div className="w-14 h-14 rounded-3xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center text-sky-400">
                  <Award className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-bold opacity-75">
                    {isAr ? 'إيقاع أيامك خلال الشهر' : 'Dein Monats-Rhythmus'}
                  </p>
                  <h3 className="text-base font-extrabold">
                    {report.bestWeekday
                      ? isAr
                        ? `أقوى يوم في أسبوعك: ${report.bestWeekday.fullName}`
                        : `Stärkster Wochentag: ${report.bestWeekday.fullName}`
                      : isAr
                      ? 'سجّل المزيد من الأيام لاكتشاف نمطك'
                      : 'Erfasse mehr Tage für dein Muster'}
                  </h3>
                  <p className="text-xs font-bold text-amber-400 tabular-nums">
                    {isAr
                      ? `متوسط مقياس الورقة: ${formatDigits(
                          report.averagePaperScore2To18,
                          settings.language,
                          settings.numberStyle
                        )} من ١٨`
                      : `Papier-Skala Schnitt: ${formatDigits(
                          report.averagePaperScore2To18,
                          settings.language,
                          settings.numberStyle
                        )} / 18`}
                  </p>
                </div>
              </>
            )}

            {slideIdx === 4 && (
              <div className="w-full space-y-2.5">
                <div className="flex items-center justify-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <span className="text-sm font-extrabold">
                    {monthLabel}{' '}
                    {report.isCurrentMonthSoFar
                      ? isAr
                        ? '(حتى الآن)'
                        : '(bisher)'
                      : ''}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2 rounded-2xl bg-current/10">
                    <p className="text-lg font-extrabold text-amber-400 tabular-nums">
                      {formatDigits(
                        `${report.overallPercent}%`,
                        settings.language,
                        settings.numberStyle
                      )}
                    </p>
                    <p className="text-[10px] font-bold opacity-80">
                      {isAr ? 'نسبة الإنجاز' : 'Erfolgsquote'}
                    </p>
                  </div>

                  <div className="p-2 rounded-2xl bg-current/10">
                    <p className="text-lg font-extrabold text-emerald-400 tabular-nums">
                      {formatDigits(
                        report.perfectDaysCount,
                        settings.language,
                        settings.numberStyle
                      )}
                    </p>
                    <p className="text-[10px] font-bold opacity-80">
                      {isAr ? 'أيام مثالية' : 'Perfekte Tage'}
                    </p>
                  </div>

                  <div className="p-2 rounded-2xl bg-current/10">
                    <p className="text-sm font-extrabold truncate">
                      {bestHabitDisplay}
                    </p>
                    <p className="text-[10px] font-bold opacity-80">
                      {isAr ? 'أقوى عادة' : 'Beste Gewohnheit'}
                    </p>
                  </div>

                  <div className="p-2 rounded-2xl bg-current/10">
                    <p className="text-sm font-extrabold text-amber-400 tabular-nums">
                      🔥{' '}
                      {formatDigits(
                        report.longestStreakOverall,
                        settings.language,
                        settings.numberStyle
                      )}
                    </p>
                    <p className="text-[10px] font-bold opacity-80">
                      {isAr ? 'أطول شعلة' : 'Längste Serie'}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] font-bold opacity-90 pt-1">
                  {friendlySentence}
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Bottom Prev / Next Story Navigation */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-current/10">
          <button
            type="button"
            disabled={slideIdx === 0}
            onClick={() => goSlide(-1)}
            className="min-h-[38px] px-3 rounded-xl bg-current/10 disabled:opacity-35 text-xs font-extrabold flex items-center gap-1"
          >
            {isAr ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
            <span>{isAr ? 'السابق' : 'Zurück'}</span>
          </button>

          <span className="text-[11px] font-extrabold tabular-nums opacity-75">
            {formatDigits(
              `${slideIdx + 1}/${totalSlides}`,
              settings.language,
              settings.numberStyle
            )}
          </span>

          <button
            type="button"
            disabled={slideIdx === totalSlides - 1}
            onClick={() => goSlide(1)}
            className="min-h-[38px] px-3 rounded-xl bg-amber-500 text-slate-950 disabled:opacity-35 text-xs font-extrabold flex items-center gap-1"
          >
            <span>{isAr ? 'التالي' : 'Weiter'}</span>
            {isAr ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Card Style, Dark/Light & Privacy Switch Customization */}
      <DesignCard className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
            <Palette className="w-4 h-4 text-amber-500" />
            <span>
              {isAr ? 'تصميم بطاقة المشاركة' : 'Karten-Design'}
            </span>
          </span>

          <div className="flex items-center gap-1">
            {(['dark', 'light'] as const).map((tm) => (
              <button
                key={tm}
                type="button"
                onClick={() => setCardThemeMode(tm)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition ${
                  cardThemeMode === tm
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tm === 'dark'
                  ? isAr
                    ? 'داكن'
                    : 'Dunkel'
                  : isAr
                  ? 'فاتح'
                  : 'Hell'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(['golden', 'midnight', 'emerald'] as StoryCardStyle[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setCardStyle(st)}
              className={`min-h-[40px] px-2 rounded-xl border text-xs font-extrabold transition ${
                cardStyle === st
                  ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {isAr ? CARD_STYLE_META[st].nameAr : CARD_STYLE_META[st].nameDe}
            </button>
          ))}
        </div>

        {/* Privacy Switch to Hide Habit Names and Notes in Shared Image */}
        <div className="pt-1 border-t border-slate-200/70 dark:border-slate-800">
          <AdatySwitchRow
            checked={hidePrivateNames}
            onChange={setHidePrivateNames}
            label={
              isAr
                ? 'مفتاح الخصوصية: إخفاء أسماء العادات والملاحظات في الصورة'
                : 'Datenschutz: Gewohnheitsnamen & Notizen im Bild ausblenden'
            }
            description={
              hidePrivateNames
                ? isAr
                  ? 'مفعل: تظهر الأرقام والنسب فقط بدون أسماء عاداتك الخاصة'
                  : 'Aktiv: Nur Zahlen & Quoten sind sichtbar'
                : undefined
            }
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <PrimaryButton
            disabled={isGeneratingImage}
            onClick={() => handleShareOrDownloadCard('share')}
          >
            <Share2 className="w-4 h-4" />
            <span>
              {isAr ? 'مشاركة كصورة' : 'Als Bild teilen'}
            </span>
          </PrimaryButton>

          <SecondaryButton
            onClick={() => handleShareOrDownloadCard('download')}
          >
            <Download className="w-4 h-4 text-amber-500" />
            <span>
              {isAr ? 'حفظ الصورة' : 'Bild speichern'}
            </span>
          </SecondaryButton>
        </div>
      </DesignCard>
    </div>
  );
};
