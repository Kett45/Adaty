import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  File,
  Share2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  SecondaryButton,
} from '../../core/DesignSystem';
import { formatFileSize } from '../../core/calendarUtils';

export const FileOpenerScreen: React.FC = () => {
  const {
    settings,
    attachments,
    viewingAttachmentId,
    goBack,
    deleteAttachmentWithUndo,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';

  const attachment = useMemo(
    () =>
      attachments.find((a) => a.id === viewingAttachmentId) ||
      attachments[0] ||
      null,
    [attachments, viewingAttachmentId]
  );

  const decodedTextContent = useMemo(() => {
    if (!attachment || attachment.type !== 'text') return '';
    try {
      if (attachment.dataUrl.includes(';base64,')) {
        const b64 = attachment.dataUrl.split(';base64,')[1] || '';
        return decodeURIComponent(escape(window.atob(b64)));
      }
      if (attachment.dataUrl.includes(',')) {
        return decodeURIComponent(attachment.dataUrl.split(',')[1] || '');
      }
      return '';
    } catch {
      return '';
    }
  }, [attachment]);

  if (!attachment) {
    return (
      <div className="space-y-4">
        <DesignCard className="p-4 text-center space-y-3">
          <p className="text-xs text-slate-500">{t('dayFilesEmpty')}</p>
          <SecondaryButton onClick={goBack} className="w-full">
            <span>{t('backBtn')}</span>
          </SecondaryButton>
        </DesignCard>
      </div>
    );
  }

  const handleDownloadOrOpen = () => {
    const a = document.createElement('a');
    a.href = attachment.dataUrl;
    a.download = attachment.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleShareOut = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        if (attachment.type === 'text' && decodedTextContent) {
          await navigator.share({
            title: attachment.name,
            text: decodedTextContent,
          });
          return;
        }
        const res = await fetch(attachment.dataUrl);
        const blob = await res.blob();
        const file = new window.File([blob], attachment.name, {
          type: attachment.mimeType || 'application/octet-stream',
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: attachment.name,
            files: [file],
          });
          return;
        }
      }
    } catch {
      // Fallback to download
    }
    handleDownloadOrOpen();
    showToast(t('savedToast'));
  };

  const handleDelete = async () => {
    await deleteAttachmentWithUndo(attachment.id);
    goBack();
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <DesignCard className="p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBack}
            className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
          >
            {isAr ? (
              <ArrowRight className="w-4 h-4" />
            ) : (
              <ArrowLeft className="w-4 h-4" />
            )}
            <span>{t('backBtn')}</span>
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="min-h-[40px] px-3 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('fileOpenerDeleteBtn')}</span>
          </button>
        </div>

        <div className="pt-1">
          <h1
            dir="auto"
            className="text-sm font-extrabold text-slate-900 dark:text-slate-100 break-all"
          >
            {attachment.name}
          </h1>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
            {attachment.type.toUpperCase()} ·{' '}
            {formatFileSize(
              attachment.sizeBytes,
              settings.language,
              settings.numberStyle
            )}{' '}
            · {attachment.date}
          </p>
        </div>
      </DesignCard>

      {/* Media / File Preview Card */}
      <DesignCard className="p-3.5 space-y-3">
        {attachment.type === 'image' && (
          <div className="space-y-1.5">
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-[repeating-conic-gradient(#cbd5e1_0%_25%,#f8fafc_0%_50%)] dark:bg-[repeating-conic-gradient(#334155_0%_25%,#0f172a_0%_50%)] bg-[length:16px_16px] flex items-center justify-center max-h-[380px]">
              <img
                src={attachment.dataUrl}
                alt={attachment.name}
                className="max-h-[380px] w-auto object-contain"
              />
            </div>
            <p className="text-[11px] text-center text-slate-400">
              {t('fileCheckerboardHint')}
            </p>
          </div>
        )}

        {attachment.type === 'audio' && (
          <div className="py-4 px-2">
            <audio
              controls
              src={attachment.dataUrl}
              className="w-full"
            />
          </div>
        )}

        {attachment.type === 'video' && (
          <div className="rounded-2xl overflow-hidden bg-slate-950">
            <video
              controls
              src={attachment.dataUrl}
              className="w-full max-h-[360px]"
            />
          </div>
        )}

        {attachment.type === 'pdf' && (
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 h-[360px]">
            <iframe
              src={attachment.dataUrl}
              title={attachment.name}
              className="w-full h-full"
            />
          </div>
        )}

        {attachment.type === 'text' && (
          <div
            dir="auto"
            className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3 text-xs font-medium text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words max-h-[340px] overflow-y-auto"
          >
            {decodedTextContent || attachment.name}
          </div>
        )}

        {attachment.type === 'file' && (
          <div className="py-8 text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center mx-auto">
              <File className="w-7 h-7" />
            </div>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {attachment.mimeType || 'Binary File'}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <PrimaryButton onClick={handleDownloadOrOpen} className="w-full">
            <Download className="w-4 h-4" />
            <span>{t('fileOpenerDownloadBtn')}</span>
          </PrimaryButton>

          <SecondaryButton onClick={handleShareOut} className="w-full">
            <Share2 className="w-4 h-4 text-amber-500" />
            <span>{t('fileOpenerShareOutBtn')}</span>
          </SecondaryButton>
        </div>
      </DesignCard>
    </div>
  );
};
