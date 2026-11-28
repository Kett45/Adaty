import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArchiveRestore,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileCheck2,
  FolderArchive,
  HardDriveDownload,
  Image as ImageIcon,
  Mic,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import { formatDigits } from '../../core/dateUtils';
import {
  DatabaseCollections,
  exportAllDatabaseStores,
  restoreAllDatabaseStores,
} from '../../data/db';

interface FullAdatyBackupBundle {
  app: 'Adaty';
  backupFormatVersion: number;
  createdAt: string;
  language: string;
  collections: Partial<DatabaseCollections>;
  localStorageSnapshot: Record<string, string>;
}

interface BackupPreviewStats {
  createdAt: string;
  fileName: string;
  fileSizeKb: number;
  habitsCount: number;
  entriesCount: number;
  goalsCount: number;
  notesCount: number;
  voiceCount: number;
  photosCount: number;
  alarmsCount: number;
  bundle: FullAdatyBackupBundle;
}

const LOCAL_STORAGE_BACKUP_KEYS = [
  'adaty_streak_freeze_wallet_v9',
  'adaty_streak_celebrated_v9',
  'adaty_widget_configs_v6',
  'adaty_active_widget_id_v6',
  'adaty_smart_reminders_state_v10',
  'adaty_export_history_v1',
];

export const BackupRestoreScreen: React.FC = () => {
  const {
    settings,
    habits,
    dayEntries,
    goals,
    notes,
    voiceNotes,
    photos,
    alarms,
    reloadAllDataFromDatabase,
    showToast,
    navigate,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const numStyle = settings.numberStyle;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [lastBackupBlob, setLastBackupBlob] = useState<{
    blob: Blob;
    fileName: string;
    sizeKb: number;
    createdAt: string;
  } | null>(null);

  const [restorePreview, setRestorePreview] = useState<BackupPreviewStats | null>(
    null
  );
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreSuccess, setRestoreSuccess] = useState(false);

  const fmtNum = (val: number | string) =>
    formatDigits(val, settings.language, numStyle);

  const handleCreateFullBackup = async () => {
    setIsCreatingBackup(true);
    setRestoreError(null);
    try {
      const collections = await exportAllDatabaseStores();
      const localStorageSnapshot: Record<string, string> = {};
      for (const key of LOCAL_STORAGE_BACKUP_KEYS) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          localStorageSnapshot[key] = val;
        }
      }

      const bundle: FullAdatyBackupBundle = {
        app: 'Adaty',
        backupFormatVersion: 10,
        createdAt: new Date().toISOString(),
        language: settings.language,
        collections,
        localStorageSnapshot,
      };

      const jsonText = JSON.stringify(bundle, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const dateStamp = new Date().toISOString().slice(0, 10);
      const fileName = `Adaty_Full_Backup_${dateStamp}.adaty-backup.json`;
      const sizeKb = Math.max(1, Math.round(blob.size / 1024));

      setLastBackupBlob({
        blob,
        fileName,
        sizeKb,
        createdAt: bundle.createdAt,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 4000);

      showToast(
        isAr
          ? 'تم إنشاء وتحميل النسخة الاحتياطية الكاملة بنجاح'
          : 'Vollständiges Backup erfolgreich erstellt und heruntergeladen'
      );
    } catch (err) {
      console.error('Full backup failed:', err);
      showToast(
        isAr
          ? 'تعذر إنشاء النسخة الاحتياطية، حاول مرة أخرى'
          : 'Backup konnte nicht erstellt werden'
      );
    } finally {
      setIsCreatingBackup(false);
    }
  };

  const handleShareBackupFile = async () => {
    if (!lastBackupBlob) return;
    const file = new File([lastBackupBlob.blob], lastBackupBlob.fileName, {
      type: 'application/json',
    });

    if (
      typeof navigator !== 'undefined' &&
      navigator.share &&
      (!navigator.canShare || navigator.canShare({ files: [file] }))
    ) {
      try {
        await navigator.share({
          title: lastBackupBlob.fileName,
          text: isAr
            ? 'النسخة الاحتياطية الكاملة لتطبيق عاداتي'
            : 'Vollständiges Adaty-Backup',
          files: [file],
        });
        return;
      } catch {
        // Fallback to download
      }
    }

    const url = URL.createObjectURL(lastBackupBlob.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = lastBackupBlob.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleSelectRestoreFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setRestoreError(null);
    setRestoreSuccess(false);
    setRestorePreview(null);

    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new Error(
          isAr
            ? 'الملف المختار تالف أو ليس ملف JSON صالحاً.'
            : 'Die gewählte Datei ist beschädigt oder kein gültiges JSON.'
        );
      }

      if (!parsed || typeof parsed !== 'object') {
        throw new Error(
          isAr
            ? 'بنية ملف النسخة الاحتياطية غير صالحة.'
            : 'Ungültige Backup-Dateistruktur.'
        );
      }

      const candidate = parsed as Partial<FullAdatyBackupBundle> & {
        collections?: Partial<DatabaseCollections>;
        stores?: Partial<DatabaseCollections>;
      };

      const rawCollections = candidate.collections || candidate.stores;

      if (
        !rawCollections ||
        typeof rawCollections !== 'object' ||
        !Array.isArray(rawCollections.habits)
      ) {
        throw new Error(
          isAr
            ? 'هذا الملف لا يحتوي على نسخة احتياطية صالحة لتطبيق عاداتي.'
            : 'Diese Datei enthält kein gültiges Adaty-Backup.'
        );
      }

      const normalizedBundle: FullAdatyBackupBundle = {
        app: 'Adaty',
        backupFormatVersion: candidate.backupFormatVersion || 10,
        createdAt: candidate.createdAt || new Date().toISOString(),
        language: candidate.language || settings.language,
        collections: rawCollections,
        localStorageSnapshot:
          candidate.localStorageSnapshot &&
          typeof candidate.localStorageSnapshot === 'object'
            ? candidate.localStorageSnapshot
            : {},
      };

      setRestorePreview({
        createdAt: normalizedBundle.createdAt,
        fileName: file.name,
        fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
        habitsCount: rawCollections.habits?.length || 0,
        entriesCount: rawCollections.dayEntries?.length || 0,
        goalsCount: rawCollections.goals?.length || 0,
        notesCount: rawCollections.notes?.length || 0,
        voiceCount: rawCollections.voiceNotes?.length || 0,
        photosCount: rawCollections.photos?.length || 0,
        alarmsCount: rawCollections.alarms?.length || 0,
        bundle: normalizedBundle,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر قراءة ملف النسخة الاحتياطية.'
            : 'Backup-Datei konnte nicht gelesen werden.';
      setRestoreError(msg);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmRestore = async () => {
    if (!restorePreview) return;
    setIsRestoring(true);
    setRestoreError(null);
    try {
      await restoreAllDatabaseStores(restorePreview.bundle.collections);

      const lsSnap = restorePreview.bundle.localStorageSnapshot || {};
      for (const [k, v] of Object.entries(lsSnap)) {
        if (typeof v === 'string') {
          localStorage.setItem(k, v);
        }
      }

      await reloadAllDataFromDatabase();
      setRestoreSuccess(true);
      setRestorePreview(null);
      showToast(
        isAr
          ? 'تمت استعادة كل بياناتك وعاداتك وتسجيلاتك بنجاح!'
          : 'Alle Daten, Gewohnheiten und Aufnahmen wurden wiederhergestellt!'
      );
    } catch (err) {
      console.error('Restore error:', err);
      setRestoreError(
        isAr
          ? 'حدث خطأ أثناء استعادة البيانات. لم يتم فقدان بياناتك الحالية.'
          : 'Fehler bei der Wiederherstellung. Aktuelle Daten blieben geschützt.'
      );
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <ScreenTopHeader
        title={t('screenBackupRestore')}
        subtitle={
          isAr
            ? 'حفظ واستعادة كل عاداتك وملاحظاتك وصوتياتك وصورك بدون إنترنت'
            : 'Alle Gewohnheiten, Notizen, Audios & Fotos offline sichern'
        }
      />

      {/* Current Device Data Overview */}
      <DesignCard className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                {isAr
                  ? 'بياناتك المحفوظة حالياً على هذا الهاتف'
                  : 'Aktuell auf diesem Gerät gespeichert'}
              </h2>
              <p className="text-xs text-slate-400">
                {isAr
                  ? 'تشمل جميع الجداول والتسجيلات الصوتية والصور والإعدادات'
                  : 'Inklusive aller Tabellen, Sprachnotizen, Fotos und Einstellungen'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 text-center">
            <div className="text-base font-extrabold text-amber-400">
              {fmtNum(habits.length)}
            </div>
            <div className="text-[11px] text-slate-400">
              {isAr ? 'عادة' : 'Gewohnheiten'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 text-center">
            <div className="text-base font-extrabold text-emerald-400">
              {fmtNum(dayEntries.length)}
            </div>
            <div className="text-[11px] text-slate-400">
              {isAr ? 'سجل يومي' : 'Einträge'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 text-center">
            <div className="text-base font-extrabold text-sky-400">
              {fmtNum(notes.length + goals.length)}
            </div>
            <div className="text-[11px] text-slate-400">
              {isAr ? 'ملاحظة وهدف' : 'Notizen & Ziele'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 text-center">
            <div className="text-sm font-bold text-rose-400 flex items-center justify-center gap-1">
              <Mic className="w-3.5 h-3.5" />
              {fmtNum(voiceNotes.length)}
            </div>
            <div className="text-[11px] text-slate-400">
              {isAr ? 'تسجيل صوتي' : 'Sprachnotizen'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 text-center">
            <div className="text-sm font-bold text-purple-400 flex items-center justify-center gap-1">
              <ImageIcon className="w-3.5 h-3.5" />
              {fmtNum(photos.length)}
            </div>
            <div className="text-[11px] text-slate-400">
              {isAr ? 'صورة مرفقة' : 'Fotos'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-2.5 text-center">
            <div className="text-sm font-bold text-amber-300">
              {fmtNum(alarms.length)}
            </div>
            <div className="text-[11px] text-slate-400">
              {isAr ? 'منبه ذكي' : 'Wecker'}
            </div>
          </div>
        </div>
      </DesignCard>

      {/* Section 1: Create Full Backup */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={
            isAr
              ? '١. إنشاء نسخة احتياطية شاملة'
              : '1. Vollständiges Backup erstellen'
          }
          subtitle={
            isAr
              ? 'ملف واحد يحتوي على كل شيء لنقله لأي هاتف جديد أو حفظه بأمان'
              : 'Eine einzige Datei mit allen Daten für ein neues Smartphone'
          }
        />

        <PrimaryButton
          onClick={handleCreateFullBackup}
          disabled={isCreatingBackup}
        >
          {isCreatingBackup ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <DatabaseBackup className="w-4 h-4" />
          )}
          <span>
            {isCreatingBackup
              ? isAr
                ? 'جاري تجهيز النسخة الاحتياطية...'
                : 'Backup wird erstellt...'
              : isAr
                ? 'إنشاء وتحميل نسخة احتياطية كاملة الآن'
                : 'Vollständiges Backup jetzt herunterladen'}
          </span>
        </PrimaryButton>

        {lastBackupBlob && (
          <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/30 p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-emerald-200 break-all">
                    {lastBackupBlob.fileName}
                  </div>
                  <div className="text-[11px] text-emerald-300/80">
                    {isAr ? 'الحجم:' : 'Größe:'} {fmtNum(lastBackupBlob.sizeKb)}{' '}
                    KB
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <SecondaryButton onClick={handleShareBackupFile}>
                <Share2 className="w-4 h-4" />
                <span>{isAr ? 'مشاركة الملف' : 'Datei teilen'}</span>
              </SecondaryButton>
              <SecondaryButton onClick={handleCreateFullBackup}>
                <Download className="w-4 h-4" />
                <span>{isAr ? 'تحميل مرة أخرى' : 'Erneut laden'}</span>
              </SecondaryButton>
            </div>
          </div>
        )}
      </DesignCard>

      {/* Section 2: Restore from Backup */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={
            isAr
              ? '٢. استعادة نسخة احتياطية من ملف'
              : '2. Backup aus Datei wiederherstellen'
          }
          subtitle={
            isAr
              ? 'اختر ملف (.json) الذي قمت بحفظه سابقاً لاسترجاع كل بياناتك'
              : 'Wähle eine zuvor gespeicherte Backup-Datei (.json) aus'
          }
        />

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleSelectRestoreFile}
          className="hidden"
        />

        <SecondaryButton onClick={() => fileInputRef.current?.click()}>
          <Upload className="w-4 h-4" />
          <span>
            {isAr
              ? 'اختيار ملف النسخة الاحتياطية من الجهاز'
              : 'Backup-Datei vom Gerät auswählen'}
          </span>
        </SecondaryButton>

        {restoreError && (
          <div className="rounded-xl bg-rose-950/50 border border-rose-500/40 p-3 flex items-start gap-2.5 text-rose-200">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-bold">
                {isAr
                  ? 'تعذر استعادة الملف المختار'
                  : 'Datei konnte nicht geladen werden'}
              </div>
              <p className="text-rose-300/90 leading-relaxed">{restoreError}</p>
            </div>
          </div>
        )}

        {restorePreview && (
          <div className="rounded-xl bg-amber-950/30 border border-amber-500/40 p-3.5 space-y-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-amber-200 break-all">
                  {restorePreview.fileName}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isAr ? 'تاريخ النسخة:' : 'Erstellt am:'}{' '}
                  {restorePreview.createdAt.slice(0, 10)} •{' '}
                  {fmtNum(restorePreview.fileSizeKb)} KB
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2 flex items-center justify-between">
                <span className="text-slate-400">
                  {isAr ? 'العادات:' : 'Gewohnheiten:'}
                </span>
                <span className="font-bold text-slate-100">
                  {fmtNum(restorePreview.habitsCount)}
                </span>
              </div>
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2 flex items-center justify-between">
                <span className="text-slate-400">
                  {isAr ? 'السجلات:' : 'Einträge:'}
                </span>
                <span className="font-bold text-slate-100">
                  {fmtNum(restorePreview.entriesCount)}
                </span>
              </div>
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2 flex items-center justify-between">
                <span className="text-slate-400">
                  {isAr ? 'الملاحظات والأهداف:' : 'Notizen & Ziele:'}
                </span>
                <span className="font-bold text-slate-100">
                  {fmtNum(restorePreview.notesCount + restorePreview.goalsCount)}
                </span>
              </div>
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2 flex items-center justify-between">
                <span className="text-slate-400">
                  {isAr ? 'الصوتيات والصور:' : 'Audios & Fotos:'}
                </span>
                <span className="font-bold text-slate-100">
                  {fmtNum(restorePreview.voiceCount + restorePreview.photosCount)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <PrimaryButton
                onClick={handleConfirmRestore}
                disabled={isRestoring}
              >
                <ArchiveRestore className="w-4 h-4" />
                <span>
                  {isRestoring
                    ? isAr
                      ? 'جاري استعادة جميع البيانات...'
                      : 'Daten werden wiederhergestellt...'
                    : isAr
                      ? 'تأكيد استعادة هذه النسخة الاحتياطية الآن'
                      : 'Wiederherstellung jetzt bestätigen'}
                </span>
              </PrimaryButton>
              <SecondaryButton onClick={() => setRestorePreview(null)}>
                <span>{isAr ? 'إلغاء' : 'Abbrechen'}</span>
              </SecondaryButton>
            </div>
          </div>
        )}

        {restoreSuccess && (
          <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {isAr
                  ? 'تمت استعادة النسخة الاحتياطية وتحديث كل الشاشات بنجاح!'
                  : 'Backup erfolgreich wiederhergestellt!'}
              </span>
            </div>
            <SecondaryButton onClick={() => navigate('home')}>
              <HardDriveDownload className="w-4 h-4" />
              <span>
                {isAr ? 'الذهاب إلى الشاشة الرئيسية' : 'Zum Startbildschirm'}
              </span>
            </SecondaryButton>
          </div>
        )}
      </DesignCard>

      {/* Link to Analytical ZIP Export */}
      <DesignCard className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-200">
              {isAr
                ? 'هل تريد تصدير ملف ZIP مقروء أو تقرير للذكاء الاصطناعي؟'
                : 'Möchtest du ein lesbares ZIP-Archiv oder einen KI-Bericht?'}
            </h3>
            <p className="text-[11px] text-slate-400">
              {isAr
                ? 'استخدم مركز التصدير المرن لتصدير يوم أو أسبوع أو شهر في مجلدات مرتبة'
                : 'Nutze das flexible Export-Center für Tage, Wochen oder Monate'}
            </p>
          </div>
        </div>
        <SecondaryButton onClick={() => navigate('export')}>
          <FolderArchive className="w-4 h-4" />
          <span>
            {isAr
              ? 'فتح مركز التصدير المرن (ZIP)'
              : 'Flexibles ZIP-Export-Center'}
          </span>
        </SecondaryButton>
      </DesignCard>
    </div>
  );
};
