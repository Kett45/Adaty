import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BellOff,
  Check,
  Image as ImageIcon,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import { readFileAsDataUrl } from '../../core/calendarUtils';
import {
  BUILT_IN_BACKGROUNDS,
  cropImageToPortraitDataUrl,
  resolveBackgroundStyle,
} from '../../core/clockUtils';
import { formatHHMMDisplay } from '../../core/dateUtils';

type BgTab = 'builtin' | 'gallery';

export const BackgroundPickerScreen: React.FC = () => {
  const {
    settings,
    backgroundDraft,
    applyBackgroundDraft,
    goBack,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialIsCustom = Boolean(
    backgroundDraft.backgroundImageUri?.startsWith('data:image')
  );
  const [activeTab, setActiveTab] = useState<BgTab>(
    initialIsCustom ? 'gallery' : 'builtin'
  );
  const [selectedUri, setSelectedUri] = useState<string>(
    backgroundDraft.backgroundImageUri || 'bg:golden_dawn'
  );
  const [rawGalleryDataUrl, setRawGalleryDataUrl] = useState<string>(
    initialIsCustom ? backgroundDraft.backgroundImageUri || '' : ''
  );
  const [zoom, setZoom] = useState<number>(1);
  const [offsetY, setOffsetY] = useState<number>(0);

  // Re-crop whenever zoom or vertical offset changes
  useEffect(() => {
    if (!rawGalleryDataUrl) return;
    let active = true;
    cropImageToPortraitDataUrl(rawGalleryDataUrl, zoom, 0, offsetY).then(
      (cropped) => {
        if (active) {
          setSelectedUri(cropped);
        }
      }
    );
    return () => {
      active = false;
    };
  }, [rawGalleryDataUrl, zoom, offsetY]);

  const handleGalleryFileChosen = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setRawGalleryDataUrl(dataUrl);
      setZoom(1);
      setOffsetY(0);
      const cropped = await cropImageToPortraitDataUrl(dataUrl, 1, 0, 0);
      setSelectedUri(cropped);
    } catch {
      // ignore
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleApplyAndReturn = () => {
    applyBackgroundDraft(selectedUri);
    showToast(t('savedToast'));
    goBack();
  };

  const resolvedBg = resolveBackgroundStyle(selectedUri);

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <DesignCard className="p-3.5 flex items-center justify-between gap-2">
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

        <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
          {t('screenBackgroundPicker')}
        </h1>

        <button
          type="button"
          onClick={handleApplyAndReturn}
          className="min-h-[40px] px-3.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
        >
          <Check className="w-4 h-4 stroke-[2.5]" />
          <span>{t('saveBtn')}</span>
        </button>
      </DesignCard>

      {/* 2 Tabs: Built-in Templates | Gallery with Crop to Fit */}
      <DesignCard className="p-1.5">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('builtin')}
            className={`min-h-[44px] rounded-xl px-2 py-1 flex items-center justify-center gap-1.5 text-xs transition ${
              activeTab === 'builtin'
                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-extrabold'
                : 'text-slate-600 dark:text-slate-400 font-bold'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t('bgPickerTabBuiltIn')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`min-h-[44px] rounded-xl px-2 py-1 flex items-center justify-center gap-1.5 text-xs transition ${
              activeTab === 'gallery'
                ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-extrabold'
                : 'text-slate-600 dark:text-slate-400 font-bold'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t('bgPickerTabGallery')}</span>
          </button>
        </div>
      </DesignCard>

      {/* TAB 1: Built-in Gradients */}
      {activeTab === 'builtin' && (
        <DesignCard className="space-y-2.5">
          <SectionHeader title={t('bgPickerTabBuiltIn')} />
          <div className="grid grid-cols-1 gap-2">
            {BUILT_IN_BACKGROUNDS.map((bg) => {
              const isSelected = selectedUri === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setSelectedUri(bg.id)}
                  className={`min-h-[54px] p-2.5 rounded-2xl border flex items-center justify-between gap-3 text-start transition ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/15 font-extrabold'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 font-bold'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl border border-white/20 shrink-0 shadow-xs"
                      style={{ background: bg.gradientCss }}
                    />
                    <span className="text-xs text-slate-900 dark:text-slate-100 truncate">
                      {isAr ? bg.nameAr : bg.nameDe}
                    </span>
                  </div>
                  {isSelected && (
                    <Check className="w-4 h-4 text-amber-500 shrink-0 stroke-[3]" />
                  )}
                </button>
              );
            })}
          </div>
        </DesignCard>
      )}

      {/* TAB 2: Gallery Photo Upload & Crop to Fit */}
      {activeTab === 'gallery' && (
        <DesignCard className="space-y-3">
          <SectionHeader title={t('bgPickerTabGallery')} />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryFileChosen}
            className="hidden"
          />

          <SecondaryButton
            onClick={() => fileInputRef.current?.click()}
            className="w-full"
          >
            <Upload className="w-4 h-4 text-amber-500" />
            <span>{t('bgPickerUploadBtn')}</span>
          </SecondaryButton>

          {rawGalleryDataUrl && (
            <div className="space-y-2.5 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {t('bgPickerZoomLabel')}
                </label>
                <input
                  type="range"
                  min={1}
                  max={2.2}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>

              {zoom > 1.02 && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    {t('bgPickerOffsetYLabel')}
                  </label>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                </div>
              )}
            </div>
          )}
        </DesignCard>
      )}

      {/* Live Preview of the Ringing Screen */}
      <DesignCard className="space-y-2.5">
        <SectionHeader title={t('bgPickerLivePreviewTitle')} />

        <div
          className="w-full h-[270px] rounded-3xl overflow-hidden relative flex flex-col justify-between p-4 text-white border border-amber-500/30 shadow-inner"
          style={{
            background: resolvedBg.gradientCss,
          }}
        >
          {resolvedBg.isCustomImage && resolvedBg.imageUrl && (
            <>
              <img
                src={resolvedBg.imageUrl}
                alt="Alarm preview"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-slate-950/45" />
            </>
          )}

          <div className="relative z-10 text-center pt-1">
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/15 text-amber-200">
              {t('appName')}
            </span>
          </div>

          <div className="relative z-10 text-center space-y-1">
            <div className="text-2xl">⏰</div>
            <div className="text-3xl font-extrabold tabular-nums">
              {formatHHMMDisplay(
                '06:30',
                settings.language,
                settings.timeFormat,
                settings.numberStyle
              )}
            </div>
            <p className="text-xs font-bold text-amber-200">
              {isAr ? 'بداية يوم نشيط' : 'Guten Morgen'}
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-2 gap-2">
            <div className="h-9 rounded-xl bg-white/20 flex items-center justify-center text-[11px] font-extrabold">
              {t('alarmRingingSnoozeBtn')}
            </div>
            <div className="h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center gap-1 text-[11px] font-extrabold">
              <BellOff className="w-3 h-3" />
              <span>{t('alarmRingingDismissBtn')}</span>
            </div>
          </div>
        </div>
      </DesignCard>

      <PrimaryButton onClick={handleApplyAndReturn} className="w-full">
        <Check className="w-4 h-4" />
        <span>{t('bgPickerApplyBtn')}</span>
      </PrimaryButton>
    </div>
  );
};
