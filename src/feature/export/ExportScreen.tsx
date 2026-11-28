import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FileArchive,
  History,
  RefreshCw,
  X,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatyCheckbox,
  AdatySwitchRow,
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import { formatFileSize } from '../../core/calendarUtils';
import { formatDigits, toISODate } from '../../core/dateUtils';
import { getMonthKeyFromISO, shiftMonthKey } from '../../core/goalNoteUtils';
import {
  buildCopyForAIPromptAndReport,
  estimateExportSizeBytes,
  ExportConfig,
  ExportDataPayload,
  ExportPeriodMode,
  runFullZipExport,
} from './exportEngine';

export const ExportScreen: React.FC = () => {
  const {
    settings,
    slots,
    habits,
    dayEntries,
    dayNotes,
    goals,
    goalSteps,
    notes,
    voiceNotes,
    photos,
    attachments,
    alarms,
    timers,
    timerPresets,
    selectedDate,
    navigate,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const todayISO = toISODate(new Date());

  const [mode, setMode] = useState<ExportPeriodMode>('month');
  const [chosenDayISO, setChosenDayISO] = useState<string>(selectedDate);
  const [weekRefISO, setWeekRefISO] = useState<string>(selectedDate);
  const [monthKey, setMonthKey] = useState<string>(() =>
    getMonthKeyFromISO(selectedDate)
  );
  const [yearStr, setYearStr] = useState<string>(() => todayISO.slice(0, 4));
  const [rangeStartISO, setRangeStartISO] = useState<string>(
    `${getMonthKeyFromISO(selectedDate)}-01`
  );
  const [rangeEndISO, setRangeEndISO] = useState<string>(todayISO);
  const [specificDays, setSpecificDays] = useState<string[]>([selectedDate]);
  const [splitPartSizeMB, setSplitPartSizeMB] = useState<number>(0);

  const [flags, setFlags] = useState({
    includeHabits: true,
    includeGoals: true,
    includeNotes: true,
    includeAlarmsTimers: true,
    includeStats: true,
    includeAudio: true,
    includePhotos: true,
    lightTextOnly: false,
  });

  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const cancelRef = useRef<boolean>(false);

  const payload: ExportDataPayload = useMemo(
    () => ({
      settings,
      slots,
      habits,
      dayEntries,
      dayNotes,
      goals,
      goalSteps,
      notes,
      voiceNotes,
      photos,
      attachments,
      alarms,
      timers,
      timerPresets,
    }),
    [
      settings,
      slots,
      habits,
      dayEntries,
      dayNotes,
      goals,
      goalSteps,
      notes,
      voiceNotes,
      photos,
      attachments,
      alarms,
      timers,
      timerPresets,
    ]
  );

  const exportConfig: ExportConfig = useMemo(
    () => ({
      mode,
      chosenDayISO,
      weekRefISO,
      monthKey,
      yearStr,
      rangeStartISO,
      rangeEndISO,
      specificDays,
      flags,
      splitPartSizeMB,
    }),
    [
      mode,
      chosenDayISO,
      weekRefISO,
      monthKey,
      yearStr,
      rangeStartISO,
      rangeEndISO,
      specificDays,
      flags,
      splitPartSizeMB,
    ]
  );

  const estimate = useMemo(
    () => estimateExportSizeBytes(exportConfig, payload),
    [exportConfig, payload]
  );

  // Calendar days for "Pick specific days"
  const calendarMonthDays = useMemo(() => {
    const [y, m] = monthKey.split('-').map(Number);
    const count = new Date(y || 2026, m || 12, 0).getDate();
    const list: { iso: string; dayNum: number }[] = [];
    for (let d = 1; d <= count; d++) {
      list.push({
        iso: `${monthKey}-${String(d).padStart(2, '0')}`,
        dayNum: d,
      });
    }
    return list;
  }, [monthKey]);

  const toggleSpecificDay = (iso: string) => {
    setSpecificDays((prev) =>
      prev.includes(iso) ? prev.filter((x) => x !== iso) : [...prev, iso]
    );
  };

  const handleRunZipExport = async () => {
    setIsExporting(true);
    setProgressPct(5);
    cancelRef.current = false;

    try {
      const res = await runFullZipExport({
        config: exportConfig,
        payload,
        onProgress: (pct) => setProgressPct(pct),
        shouldCancel: () => cancelRef.current,
      });

      if (!res) {
        showToast(
          isAr ? 'تم إلغاء التصدير بأمان' : 'Export sicher abgebrochen'
        );
        return;
      }

      const filesToShare = res.parts.map(
        (p) => new File([p.blob], p.fileName, { type: 'application/zip' })
      );

      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: filesToShare })
      ) {
        try {
          await navigator.share({
            title: isAr ? 'تصدير بيانات عاداتي' : 'Adaty Datenexport',
            files: filesToShare,
          });
          showToast(
            isAr
              ? 'تم تصدير ومشاركة ملف ZIP بنجاح ✅'
              : 'ZIP-Export erfolgreich geteilt ✅'
          );
          return;
        } catch {
          // fallback to download
        }
      }

      // Download each ZIP part to phone
      for (const part of res.parts) {
        const url = URL.createObjectURL(part.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = part.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }

      showToast(
        isAr
          ? `تم حفظ ملف التصدير (${res.parts[0].fileName}) على جهازك ✅`
          : `ZIP-Datei (${res.parts[0].fileName}) gespeichert ✅`
      );
    } finally {
      setIsExporting(false);
      setProgressPct(0);
    }
  };

  const handleCopyForAI = async () => {
    const text = buildCopyForAIPromptAndReport(exportConfig, payload);
    try {
      await navigator.clipboard.writeText(text);
      showToast(
        isAr
          ? 'تم نسخ التقرير مع أمر الذكاء الاصطناعي الجاهز! الصقه في أي نموذج AI ✅'
          : 'Bericht & KI-Prompt in die Zwischenablage kopiert ✅'
      );
    } catch {
      showToast(isAr ? 'تعذر النسخ للحافظة' : 'Kopieren fehlgeschlagen');
    }
  };

  const PERIOD_OPTIONS: { id: ExportPeriodMode; ar: string; de: string }[] = [
    { id: 'today', ar: 'اليوم', de: 'Heute' },
    { id: 'chosenDay', ar: 'يوم محدد', de: 'Einzelner Tag' },
    { id: 'week', ar: 'أسبوع', de: 'Woche' },
    { id: 'month', ar: 'شهر', de: 'Monat' },
    { id: 'year', ar: 'سنة كاملة', de: 'Ganzes Jahr' },
    { id: 'customRange', ar: 'من تاريخ إلى تاريخ', de: 'Zeitraum' },
    { id: 'specificDays', ar: 'تحديد أيام من التقويم', de: 'Tage wählen' },
    { id: 'everything', ar: 'كل البيانات', de: 'Alles' },
  ];

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenExport')}
        subtitle={t('smallPhoneVerified')}
        rightSlot={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate('export-history')}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
              title={t('screenExportHistory')}
            >
              <History className="w-4 h-4 text-amber-500" />
            </button>
            <button
              type="button"
              onClick={() => navigate('backup-restore')}
              className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
              title={t('screenBackupRestore')}
            >
              <RefreshCw className="w-4 h-4 text-amber-500" />
            </button>
          </div>
        }
      />

      {/* Block 1: Period Selection */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={
            isAr
              ? '١. اختر الفترة المطلوب تصديرها'
              : '1. Zeitraum für den Export wählen'
          }
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`min-h-[42px] px-2.5 py-1.5 rounded-xl border text-xs font-extrabold transition ${
                mode === opt.id
                  ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                  : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {isAr ? opt.ar : opt.de}
            </button>
          ))}
        </div>

        {/* Dynamic Sub-Picker for Selected Mode */}
        {mode === 'chosenDay' && (
          <div className="pt-1">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              {isAr ? 'اختر اليوم:' : 'Tag auswählen:'}
            </label>
            <input
              type="date"
              value={chosenDayISO}
              onChange={(e) => setChosenDayISO(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
            />
          </div>
        )}

        {mode === 'week' && (
          <div className="pt-1">
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
              {isAr
                ? 'اختر أي يوم داخل الأسبوع المطلوب:'
                : 'Wähle einen Tag innerhalb der gewünschten Woche:'}
            </label>
            <input
              type="date"
              value={weekRefISO}
              onChange={(e) => setWeekRefISO(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
            />
          </div>
        )}

        {mode === 'month' && (
          <div className="flex items-center justify-between gap-2 pt-1 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-2xl">
            <button
              type="button"
              onClick={() => setMonthKey(shiftMonthKey(monthKey, -1))}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold shadow-2xs"
            >
              {isAr ? 'الشهر السابق' : 'Vorheriger'}
            </button>
            <span className="text-xs font-extrabold tabular-nums">
              {formatDigits(monthKey, settings.language, settings.numberStyle)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey(shiftMonthKey(monthKey, 1))}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold shadow-2xs"
            >
              {isAr ? 'الشهر التالي' : 'Nächster'}
            </button>
          </div>
        )}

        {mode === 'year' && (
          <div className="flex items-center gap-2 pt-1">
            {['2025', '2026', '2027'].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setYearStr(yr)}
                className={`flex-1 min-h-[42px] rounded-xl border text-xs font-extrabold ${
                  yearStr === yr
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                {formatDigits(yr, settings.language, settings.numberStyle)}
              </button>
            ))}
          </div>
        )}

        {mode === 'customRange' && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                {isAr ? 'من تاريخ:' : 'Von:'}
              </label>
              <input
                type="date"
                value={rangeStartISO}
                onChange={(e) => setRangeStartISO(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                {isAr ? 'إلى تاريخ:' : 'Bis:'}
              </label>
              <input
                type="date"
                value={rangeEndISO}
                onChange={(e) => setRangeEndISO(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              />
            </div>
          </div>
        )}

        {mode === 'specificDays' && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMonthKey(shiftMonthKey(monthKey, -1))}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {isAr ? 'السابق' : 'Zurück'}
              </button>
              <span className="text-xs font-extrabold tabular-nums">
                {formatDigits(
                  monthKey,
                  settings.language,
                  settings.numberStyle
                )}{' '}
                ({formatDigits(
                  specificDays.length,
                  settings.language,
                  settings.numberStyle
                )}{' '}
                {isAr ? 'يوم محدد' : 'Tage'})
              </span>
              <button
                type="button"
                onClick={() => setMonthKey(shiftMonthKey(monthKey, 1))}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                {isAr ? 'التالي' : 'Weiter'}
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarMonthDays.map((d) => {
                const picked = specificDays.includes(d.iso);
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => toggleSpecificDay(d.iso)}
                    className={`min-h-[36px] rounded-xl text-xs font-extrabold tabular-nums border transition ${
                      picked
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {formatDigits(
                      d.dayNum,
                      settings.language,
                      settings.numberStyle
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </DesignCard>

      {/* Block 2: Choose What Goes Inside + Light Text-Only Mode Switch */}
      <DesignCard className="space-y-2">
        <SectionHeader
          title={
            isAr
              ? '٢. اختر المحتويات داخل ملف التصدير'
              : '2. Inhalte des Exports wählen'
          }
        />

        <div className="p-2 rounded-2xl bg-amber-500/10 border border-amber-500/30">
          <AdatySwitchRow
            checked={flags.lightTextOnly}
            onChange={(next) =>
              setFlags((prev) => ({ ...prev, lightTextOnly: next }))
            }
            label={
              isAr
                ? 'نسخة خفيفة بدون صوت وصور (نص فقط للذكاء الاصطناعي)'
                : 'Leichte Version ohne Audio & Fotos (nur Text für KI)'
            }
            description={
              isAr
                ? 'تُبقي كل الجداول والملاحظات والتقارير بدون ملفات الميديا الكبيرة'
                : 'Behält alle Tabellen, Notizen & Berichte ohne große Mediendateien'
            }
          />
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          <AdatyCheckbox
            checked={flags.includeHabits}
            onChange={() =>
              setFlags((p) => ({ ...p, includeHabits: !p.includeHabits }))
            }
            label={
              isAr
                ? 'العادات والتسجيلات اليومية (entries.csv)'
                : 'Gewohnheiten & Einträge (entries.csv)'
            }
          />
          <AdatyCheckbox
            checked={flags.includeGoals}
            onChange={() =>
              setFlags((p) => ({ ...p, includeGoals: !p.includeGoals }))
            }
            label={
              isAr
                ? 'الأهداف وخطواتها التفصيلية'
                : 'Ziele & Unterschritte'
            }
          />
          <AdatyCheckbox
            checked={flags.includeNotes}
            onChange={() =>
              setFlags((p) => ({ ...p, includeNotes: !p.includeNotes }))
            }
            label={
              isAr
                ? 'ملاحظات الأيام والملاحظات الحرة (.md)'
                : 'Tagesnotizen & freie Notizen (.md)'
            }
          />
          <AdatyCheckbox
            checked={flags.includeStats}
            onChange={() =>
              setFlags((p) => ({ ...p, includeStats: !p.includeStats }))
            }
            label={
              isAr
                ? 'إحصائيات الفترة وملخص report.md'
                : 'Statistiken & report.md Zusammenfassung'
            }
          />
          <AdatyCheckbox
            checked={flags.includeAlarmsTimers}
            onChange={() =>
              setFlags((p) => ({
                ...p,
                includeAlarmsTimers: !p.includeAlarmsTimers,
              }))
            }
            label={
              isAr
                ? 'إعدادات المنبهات والمؤقتات'
                : 'Wecker- & Timer-Einstellungen'
            }
          />
          <AdatyCheckbox
            checked={flags.includeAudio && !flags.lightTextOnly}
            onChange={() =>
              setFlags((p) => ({
                ...p,
                includeAudio: !p.includeAudio,
                lightTextOnly: false,
              }))
            }
            label={
              isAr
                ? 'التسجيلات الصوتية اليومية (audio/)'
                : 'Sprachaufnahmen (audio/)'
            }
          />
          <AdatyCheckbox
            checked={flags.includePhotos && !flags.lightTextOnly}
            onChange={() =>
              setFlags((p) => ({
                ...p,
                includePhotos: !p.includePhotos,
                lightTextOnly: false,
              }))
            }
            label={
              isAr ? 'الصور اليومية (photos/)' : 'Tagesfotos (photos/)'
            }
          />
        </div>
      </DesignCard>

      {/* Block 3: Size Estimate, Multi-part Split Option & Export Actions */}
      <DesignCard className="space-y-3">
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileArchive className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200 truncate">
              {isAr
                ? `الحجم المتوقع (${formatDigits(
                    estimate.datesCount,
                    settings.language,
                    settings.numberStyle
                  )} يوم):`
                : `Geschätzte Größe (${formatDigits(
                    estimate.datesCount,
                    settings.language,
                    settings.numberStyle
                  )} Tage):`}
            </span>
          </div>
          <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
            {formatFileSize(
              estimate.estimatedBytes,
              settings.language,
              settings.numberStyle
            )}
          </span>
        </div>

        {/* Optional Split into Parts for Very Large Exports */}
        <div className="space-y-1">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {isAr
              ? 'تقسيم ملف ZIP لو الحجم كبير جداً:'
              : 'ZIP-Aufteilung bei sehr großen Exporten:'}
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { mb: 0, ar: 'ملف واحد', de: '1 Datei' },
              { mb: 10, ar: '10 MB', de: '10 MB' },
              { mb: 25, ar: '25 MB', de: '25 MB' },
              { mb: 50, ar: '50 MB', de: '50 MB' },
            ].map((sp) => (
              <button
                key={sp.mb}
                type="button"
                onClick={() => setSplitPartSizeMB(sp.mb)}
                className={`min-h-[36px] rounded-xl border text-[11px] font-extrabold ${
                  splitPartSizeMB === sp.mb
                    ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {isAr ? sp.ar : sp.de}
              </button>
            ))}
          </div>
        </div>

        {/* Progress Bar with Cancel when Exporting */}
        {isExporting && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/40 space-y-2">
            <div className="flex items-center justify-between text-xs font-extrabold text-amber-700 dark:text-amber-300">
              <span>
                {isAr
                  ? 'جاري تجهيز وضغط ملفات التصدير...'
                  : 'Export-Archiv wird gepackt...'}
              </span>
              <span className="tabular-nums">
                {formatDigits(
                  `${progressPct}%`,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                cancelRef.current = true;
              }}
              className="w-full min-h-[38px] rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-extrabold flex items-center justify-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t('cancelBtn')}</span>
            </button>
          </div>
        )}

        <div className="space-y-2 pt-1">
          <PrimaryButton
            disabled={isExporting}
            onClick={handleRunZipExport}
            className="w-full"
          >
            <Download className="w-4 h-4" />
            <span>
              {isAr
                ? 'تصدير ومشاركة ملف ZIP الكامل'
                : 'Vollständiges ZIP exportieren & teilen'}
            </span>
          </PrimaryButton>

          <SecondaryButton onClick={handleCopyForAI} className="w-full">
            <Copy className="w-4 h-4 text-amber-500" />
            <span>
              {isAr
                ? 'نسخ للذكاء الاصطناعي (أمر جاهز + التقرير)'
                : 'Für KI kopieren (Fertiger Prompt + Bericht)'}
            </span>
          </SecondaryButton>
        </div>
      </DesignCard>
    </div>
  );
};
