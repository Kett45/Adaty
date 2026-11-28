import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Share2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { DesignCard, PrimaryButton } from '../../core/DesignSystem';
import { formatFileSize } from '../../core/calendarUtils';
import {
  formatDigits,
  formatTodayHeaderDate,
  parseISODate,
} from '../../core/dateUtils';

export const PhotoViewerScreen: React.FC = () => {
  const {
    settings,
    photos,
    viewingPhotoId,
    selectedDate,
    goBack,
    openPhotoViewer,
    openDayScreen,
    openQuickCameraForContext,
    updatePhotoCaption,
    deletePhotoWithUndo,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';

  const currentPhoto = useMemo(() => {
    if (viewingPhotoId) {
      const found = photos.find((p) => p.id === viewingPhotoId);
      if (found) return found;
    }
    return photos.find((p) => p.date === selectedDate) || photos[0] || null;
  }, [photos, viewingPhotoId, selectedDate]);

  const dayPhotos = useMemo(() => {
    if (!currentPhoto) return [];
    return photos.filter((p) => p.date === currentPhoto.date);
  }, [photos, currentPhoto]);

  const currentIndex = useMemo(() => {
    if (!currentPhoto) return 0;
    const idx = dayPhotos.findIndex((p) => p.id === currentPhoto.id);
    return idx >= 0 ? idx : 0;
  }, [dayPhotos, currentPhoto]);

  const [captionDraft, setCaptionDraft] = useState<string>(
    currentPhoto?.caption || ''
  );

  useEffect(() => {
    setCaptionDraft(currentPhoto?.caption || '');
  }, [currentPhoto]);

  if (!currentPhoto) {
    return (
      <div className="space-y-4">
        <DesignCard className="p-3 flex items-center justify-between">
          <button
            type="button"
            onClick={goBack}
            className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1.5"
          >
            {isAr ? (
              <ArrowRight className="w-4 h-4" />
            ) : (
              <ArrowLeft className="w-4 h-4" />
            )}
            <span>{t('backBtn')}</span>
          </button>
          <span className="text-sm font-extrabold">
            {t('screenPhotoViewer')}
          </span>
          <span className="w-9" />
        </DesignCard>

        <DesignCard className="py-8 px-4 text-center space-y-3">
          <Camera className="w-8 h-8 text-amber-500 mx-auto" />
          <p className="text-xs font-bold text-slate-500">
            {t('photoEmptyDay')}
          </p>
          <PrimaryButton
            onClick={openQuickCameraForContext}
            className="mx-auto"
          >
            <Camera className="w-4 h-4" />
            <span>{t('screenQuickCamera')}</span>
          </PrimaryButton>
        </DesignCard>
      </div>
    );
  }

  const photoDateHeader = formatTodayHeaderDate(
    parseISODate(currentPhoto.date),
    settings.language,
    settings.numberStyle
  );

  const goPrevPhoto = () => {
    if (dayPhotos.length <= 1) return;
    const nextIdx = (currentIndex - 1 + dayPhotos.length) % dayPhotos.length;
    openPhotoViewer(dayPhotos[nextIdx].id);
  };

  const goNextPhoto = () => {
    if (dayPhotos.length <= 1) return;
    const nextIdx = (currentIndex + 1) % dayPhotos.length;
    openPhotoViewer(dayPhotos[nextIdx].id);
  };

  const handleSaveCaption = async () => {
    await updatePhotoCaption(currentPhoto.id, captionDraft.trim());
    showToast(t('savedToast'));
  };

  const handleSharePhoto = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: currentPhoto.caption || 'Adaty Photo',
          text: currentPhoto.caption || currentPhoto.date,
        });
        return;
      }
    } catch {
      // fallback to download
    }
    const a = document.createElement('a');
    a.href = currentPhoto.dataUrl;
    a.download = `Adaty_${currentPhoto.date}.jpg`;
    a.click();
  };

  return (
    <div className="space-y-3.5">
      {/* Top Bar: Back + Day Link + Photo Counter + Delete */}
      <DesignCard className="p-3 flex items-center justify-between gap-2">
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
          onClick={() => openDayScreen(currentPhoto.date)}
          className="text-xs font-extrabold text-amber-600 dark:text-amber-400 flex items-center gap-1 truncate"
        >
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {photoDateHeader.dateText} (
            {formatDigits(
              `${currentIndex + 1}/${dayPhotos.length}`,
              settings.language,
              settings.numberStyle
            )}
            )
          </span>
        </button>

        <button
          type="button"
          onClick={async () => {
            await deletePhotoWithUndo(currentPhoto.id);
            goBack();
          }}
          className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center"
          title={t('deleteBtn')}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </DesignCard>

      {/* Main Photo Display with Left/Right Swipe/Arrow Navigation */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 aspect-[3/4] max-h-[410px] flex items-center justify-center">
        <img
          src={currentPhoto.dataUrl}
          alt={currentPhoto.caption || currentPhoto.date}
          className="max-w-full max-h-full object-contain"
        />

        {dayPhotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrevPhoto}
              className="absolute start-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-2xl bg-slate-900/75 text-white border border-white/20 flex items-center justify-center active:scale-95 transition"
              aria-label="Previous photo"
            >
              {isAr ? (
                <ChevronRight className="w-5 h-5" />
              ) : (
                <ChevronLeft className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={goNextPhoto}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-2xl bg-slate-900/75 text-white border border-white/20 flex items-center justify-center active:scale-95 transition"
              aria-label="Next photo"
            >
              {isAr ? (
                <ChevronLeft className="w-5 h-5" />
              ) : (
                <ChevronRight className="w-5 h-5" />
              )}
            </button>
          </>
        )}

        {/* Compressed Metadata Badge */}
        <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-[11px] font-bold text-white/90 bg-slate-950/75 backdrop-blur-xs px-3 py-1.5 rounded-xl">
          <span>
            {formatDigits(
              `${currentPhoto.width}×${currentPhoto.height}`,
              settings.language,
              settings.numberStyle
            )}
          </span>
          <span>
            {formatFileSize(
              currentPhoto.sizeBytes,
              settings.language,
              settings.numberStyle
            )}
          </span>
        </div>
      </div>

      {/* Caption Input + Share & Download */}
      <DesignCard className="p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            dir="auto"
            value={captionDraft}
            onChange={(e) => setCaptionDraft(e.target.value)}
            placeholder={t('photoCaptionPlaceholder')}
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveCaption}
            className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 active:scale-95 transition"
            title={t('saveBtn')}
          >
            <Check className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleSharePhoto}
            className="min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Share2 className="w-3.5 h-3.5 text-amber-500" />
            <span>{isAr ? 'مشاركة' : 'Teilen'}</span>
          </button>

          <a
            href={currentPhoto.dataUrl}
            download={`Adaty_${currentPhoto.date}.jpg`}
            className="min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5 text-amber-500" />
            <span>{isAr ? 'تنزيل' : 'Speichern'}</span>
          </a>
        </div>
      </DesignCard>
    </div>
  );
};
