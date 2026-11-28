import React, { useMemo, useState } from 'react';
import {
  Copy,
  FileArchive,
  History,
  Share2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
} from '../../core/DesignSystem';
import { formatFileSize } from '../../core/calendarUtils';
import { formatDigits } from '../../core/dateUtils';
import {
  deleteExportHistoryItem,
  ExportDataPayload,
  ExportHistoryItem,
  loadExportHistory,
  runFullZipExport,
} from './exportEngine';

export const ExportHistoryScreen: React.FC = () => {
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
    navigate,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const [historyList, setHistoryList] = useState<ExportHistoryItem[]>(() =>
    loadExportHistory()
  );
  const [busyId, setBusyId] = useState<string | null>(null);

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

  const handleReshare = async (item: ExportHistoryItem) => {
    setBusyId(item.id);
    try {
      const res = await runFullZipExport({
        config: item.config,
        payload,
      });
      if (!res) return;

      const files = res.parts.map(
        (p) => new File([p.blob], p.fileName, { type: 'application/zip' })
      );

      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files })
      ) {
        try {
          await navigator.share({
            title: isAr ? item.periodLabelAr : item.periodLabelDe,
            files,
          });
          showToast(
            isAr ? 'تمت إعادة المشاركة بنجاح ✅' : 'Erneut geteilt ✅'
          );
          return;
        } catch {
          // fallback to download
        }
      }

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
          ? 'تم تحميل ملف التصدير مرة أخرى ✅'
          : 'Export-Datei erneut heruntergeladen ✅'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyReport = async (item: ExportHistoryItem) => {
    try {
      await navigator.clipboard.writeText(item.cachedReportMd || '');
      showToast(
        isAr
          ? 'تم نسخ تقرير هذا التصدير للحافظة ✅'
          : 'Bericht in die Zwischenablage kopiert ✅'
      );
    } catch {
      // ignore
    }
  };

  const handleDeleteRecord = (id: string) => {
    const updated = deleteExportHistoryItem(id);
    setHistoryList(updated);
    showToast(
      isAr
        ? 'تم حذف السجل (بيانات تطبيقك الأصلية محفوظة كما هي)'
        : 'Eintrag gelöscht (App-Daten bleiben unverändert)'
    );
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenExportHistory')}
        subtitle={
          isAr
            ? 'حذف أو مشاركة أي تصدير لا يغير بيانات التطبيق'
            : 'Exporte verändern niemals deine App-Daten'
        }
      />

      {historyList.length === 0 ? (
        <DesignCard className="text-center py-8 px-4 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <History className="w-6 h-6" />
          </div>
          <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {isAr ? 'لا توجد تصديرات سابقة بعد' : 'Noch keine früheren Exporte'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
            {isAr
              ? 'أي ملف ZIP تقوم بتصديره سيظهر هنا مع حجمه وتاريخه لإعادة مشاركته في أي وقت.'
              : 'Jeder ZIP-Export wird hier mit Datum und Größe aufgelistet.'}
          </p>
          <PrimaryButton
            onClick={() => navigate('export')}
            className="mx-auto"
          >
            <span>{isAr ? 'اذهب لشاشة التصدير' : 'Zum Export'}</span>
          </PrimaryButton>
        </DesignCard>
      ) : (
        <div className="space-y-2.5">
          {historyList.map((item) => {
            const dtText = item.createdAt.slice(0, 16).replace('T', ' ');
            return (
              <DesignCard key={item.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                      <FileArchive className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                        {isAr ? item.periodLabelAr : item.periodLabelDe}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {formatDigits(
                          dtText,
                          settings.language,
                          settings.numberStyle
                        )}{' '}
                        ·{' '}
                        {formatFileSize(
                          item.sizeBytes,
                          settings.language,
                          settings.numberStyle
                        )}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                    {item.lightTextOnly
                      ? isAr
                        ? 'نصي خفيف'
                        : 'Nur Text'
                      : isAr
                      ? 'كامل بالوسائط'
                      : 'Vollständig'}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleReshare(item)}
                    className="min-h-[38px] px-3 py-1 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>
                      {isAr ? 'إعادة مشاركة ZIP' : 'Erneut teilen'}
                    </span>
                  </button>

                  {item.cachedReportMd && (
                    <button
                      type="button"
                      onClick={() => handleCopyReport(item)}
                      className="min-h-[38px] px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5 text-amber-500" />
                      <span>{isAr ? 'نسخ التقرير' : 'Bericht'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteRecord(item.id)}
                    className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center active:scale-95 transition"
                    aria-label={t('deleteBtn')}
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
