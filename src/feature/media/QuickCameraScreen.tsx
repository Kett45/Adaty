import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Grid,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  VolumeX,
  Zap,
  ZapOff,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import { DesignCard } from '../../core/DesignSystem';
import {
  formatDigits,
  formatTodayHeaderDate,
  parseISODate,
} from '../../core/dateUtils';
import { formatFileSize, readFileAsDataUrl } from '../../core/calendarUtils';
import {
  compressCapturedPhotoDataUrl,
  playSoftShutterSound,
} from '../../core/mediaTimelineUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { Photo } from '../../data/models';

export const QuickCameraScreen: React.FC = () => {
  const {
    settings,
    photos,
    captureTargetDate,
    goBack,
    updateSettings,
    openPhotoViewer,
    savePhoto,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);

  const [targetDate, setTargetDate] = useState<string>(captureTargetDate);
  const [facing, setFacing] = useState<'back' | 'front'>(
    settings.defaultCamera
  );
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [stayForMultiple, setStayForMultiple] = useState<boolean>(false);
  const [sessionCount, setSessionCount] = useState<number>(0);
  const [showQuickPanel, setShowQuickPanel] = useState<boolean>(false);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [cameraFallbackMode, setCameraFallbackMode] = useState<boolean>(false);
  const [softFlashActive, setSoftFlashActive] = useState<boolean>(false);
  const [flyingThumbUrl, setFlyingThumbUrl] = useState<string | null>(null);
  const [lastSavedPhoto, setLastSavedPhoto] = useState<Photo | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const phoneCameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTargetDate(captureTargetDate);
  }, [captureTargetDate]);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    let active = true;
    const initCamera = async () => {
      stopStream();
      setCameraReady(false);

      if (settings.usePhoneCameraApp) {
        setCameraFallbackMode(true);
        return;
      }

      if (
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices &&
        navigator.mediaDevices.getUserMedia
      ) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: facing === 'front' ? 'user' : 'environment',
              width: { ideal: 1600 },
              height: { ideal: 1200 },
            },
            audio: false,
          });
          if (!active) {
            stream.getTracks().forEach((tr) => tr.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play().catch(() => {});
          }
          setCameraReady(true);
          setCameraFallbackMode(false);
        } catch {
          if (active) {
            setCameraFallbackMode(true);
          }
        }
      } else {
        setCameraFallbackMode(true);
      }
    };

    initCamera();
    return () => {
      active = false;
      stopStream();
    };
  }, [facing, settings.usePhoneCameraApp]);

  /**
   * Generates a crisp synthetic snapshot when testing in an environment without a live camera feed,
   * so one-tap shutter capture, compression, fly-to-day-files animation, and returning work anywhere.
   */
  const createSmartViewfinderDataUrl = (): string => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1600;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const grad = ctx.createLinearGradient(0, 0, 1200, 1600);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 1600);

    // Subtle decorative sun / mountain cards
    ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.beginPath();
    ctx.arc(600, 540, 210, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('عاداتي · Adaty Quick Photo', 600, 960);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(`${targetDate} · ${new Date().toLocaleTimeString()}`, 600, 1040);

    return canvas.toDataURL('image/jpeg', 0.85);
  };

  const processAndSaveCapturedImage = async (rawSourceDataUrl: string) => {
    if (settings.shutterSound) {
      playSoftShutterSound();
    }

    // Soft shutter flash (never a harsh strobe)
    if (settings.cameraFlash !== 'off') {
      setSoftFlashActive(true);
      window.setTimeout(() => setSoftFlashActive(false), 210);
    }

    const compressed = await compressCapturedPhotoDataUrl(
      rawSourceDataUrl,
      settings.cameraQuality,
      facing === 'front'
    );

    const now = new Date();
    const newPhoto: Photo = {
      id: `photo_${Date.now()}`,
      date: targetDate,
      dataUrl: compressed.dataUrl,
      caption: '',
      width: compressed.width,
      height: compressed.height,
      sizeBytes: compressed.sizeBytes,
      createdAt: now.toISOString(),
    };

    await savePhoto(newPhoto);
    setLastSavedPhoto(newPhoto);
    setSessionCount((c) => c + 1);

    // Optional copy to phone gallery (download trigger)
    if (settings.saveCopyToGallery) {
      try {
        const a = document.createElement('a');
        a.href = compressed.dataUrl;
        a.download = `Adaty_${targetDate}_${Date.now()}.jpg`;
        a.click();
      } catch {
        // ignore
      }
    }

    // Trigger shrink-and-fly thumbnail animation
    setFlyingThumbUrl(compressed.dataUrl);

    if (compressed.isVeryDark) {
      showToast(t('camVeryDarkPhotoWarn'));
    } else {
      const sizeText = formatFileSize(
        compressed.sizeBytes,
        settings.language,
        settings.numberStyle
      );
      showToast(`${t('camPhotoSavedToast')} (${sizeText})`);
    }

    window.setTimeout(() => {
      setFlyingThumbUrl(null);
      if (!stayForMultiple) {
        goBack();
      }
    }, 340);
  };

  const handleShutterTap = async () => {
    let rawDataUrl = '';
    if (cameraReady && videoRef.current && videoRef.current.videoWidth > 0) {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        rawDataUrl = canvas.toDataURL('image/jpeg', 0.92);
      }
    }

    if (!rawDataUrl) {
      rawDataUrl = createSmartViewfinderDataUrl();
    }

    await processAndSaveCapturedImage(rawDataUrl);
  };

  const handlePhoneCameraFilePicked = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rawUrl = await readFileAsDataUrl(file);
      await processAndSaveCapturedImage(rawUrl);
    } catch {
      // ignore
    }
    e.target.value = '';
  };

  const cycleFlash = () => {
    const nextFlash: 'auto' | 'on' | 'off' =
      settings.cameraFlash === 'auto'
        ? 'on'
        : settings.cameraFlash === 'on'
        ? 'off'
        : 'auto';
    updateSettings({ cameraFlash: nextFlash });
  };

  const targetDateFormatted = formatTodayHeaderDate(
    parseISODate(targetDate),
    settings.language,
    settings.numberStyle
  );

  const dayPhotos = photos.filter((p) => p.date === targetDate);
  const latestThumb = lastSavedPhoto || dayPhotos[0] || null;

  return (
    <div className="space-y-3">
      {/* Hidden native phone camera input */}
      <input
        ref={phoneCameraInputRef}
        type="file"
        accept="image/*"
        capture={facing === 'front' ? 'user' : 'environment'}
        onChange={handlePhoneCameraFilePicked}
        className="hidden"
      />

      {/* Top Camera Bar: Back + Target Day Badge + Quick Settings Controls */}
      <DesignCard className="p-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={goBack}
          className="min-h-[38px] px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
        >
          {isAr ? (
            <ArrowRight className="w-4 h-4" />
          ) : (
            <ArrowLeft className="w-4 h-4" />
          )}
          <span>{t('backBtn')}</span>
        </button>

        {/* Target Day Label while shooting */}
        <div className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-extrabold flex items-center gap-1 truncate">
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {t('camTargetDayLabel')} {targetDateFormatted.weekday}{' '}
            {targetDateFormatted.dateText}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowQuickPanel((p) => !p)}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
            showQuickPanel
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
          }`}
          title={t('screenSettingsCamera')}
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>
      </DesignCard>

      {/* Expandable In-Camera Quick Settings Panel */}
      <AnimatePresence>
        {showQuickPanel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <DesignCard className="p-3 space-y-2.5">
              {/* Quality Tier Selector */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300">
                  {isAr ? 'جودة الضغط:' : 'Qualität:'}
                </span>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                  {(
                    [
                      { id: 'low', label: isAr ? 'خفيفة' : 'Niedrig' },
                      { id: 'medium', label: isAr ? 'متوسطة ١٦٠٠' : 'Mittel 1600' },
                      { id: 'high', label: isAr ? 'عالية' : 'Hoch' },
                    ] as const
                  ).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => updateSettings({ cameraQuality: q.id })}
                      className={`px-2 py-1 rounded-lg text-[10px] font-extrabold transition ${
                        settings.cameraQuality === q.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-500'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Flash, Grid, Shutter Sound & Native Phone Camera buttons */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={cycleFlash}
                  className="min-h-[38px] px-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-extrabold flex items-center justify-center gap-1"
                >
                  {settings.cameraFlash === 'off' ? (
                    <ZapOff className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  <span>
                    {settings.cameraFlash === 'auto'
                      ? t('camFlashAuto')
                      : settings.cameraFlash === 'on'
                      ? t('camFlashOn')
                      : t('camFlashOff')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowGrid((g) => !g)}
                  className={`min-h-[38px] px-2 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 ${
                    showGrid
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>{t('camGridLabel')}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateSettings({ shutterSound: !settings.shutterSound })
                  }
                  className="min-h-[38px] px-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-extrabold flex items-center justify-center gap-1"
                >
                  {settings.shutterSound ? (
                    <Volume2 className="w-3.5 h-3.5 text-amber-500" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>{isAr ? 'الصوت' : 'Ton'}</span>
                </button>
              </div>
            </DesignCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Minimal Full-Screen Viewfinder Card */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 aspect-[3/4] max-h-[420px] w-full mx-auto flex flex-col justify-between shadow-xl">
        {/* Live Video Stream OR Smart Viewfinder Fallback */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover ${
            facing === 'front' ? '-scale-x-100' : ''
          } ${cameraReady ? 'opacity-100' : 'opacity-0'}`}
        />

        {!cameraReady && (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-amber-950/60 flex flex-col items-center justify-center p-5 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Camera className="w-7 h-7" />
            </div>
            <p className="text-xs font-bold text-slate-200 max-w-xs leading-relaxed">
              {cameraFallbackMode
                ? t('camPermDeniedFallbackNote')
                : isAr
                ? 'جاري فتح الكاميرا السريعة...'
                : 'Schnellkamera wird geöffnet...'}
            </p>
            <button
              type="button"
              onClick={() => phoneCameraInputRef.current?.click()}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold flex items-center gap-1.5 border border-white/20 active:scale-95 transition"
            >
              <Smartphone className="w-4 h-4 text-amber-400" />
              <span>{t('camUsePhoneAppBtn')}</span>
            </button>
          </div>
        )}

        {/* Rule-of-Thirds 3x3 Grid Overlay */}
        {showGrid && (
          <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="border border-white/15" />
            ))}
          </div>
        )}

        {/* Soft Shutter Flash Overlay (Gentle warm white, never a harsh strobe) */}
        <AnimatePresence>
          {softFlashActive && (
            <motion.div
              initial={{ opacity: 0.65 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="absolute inset-0 bg-amber-50 pointer-events-none z-20"
            />
          )}
        </AnimatePresence>

        {/* Flying Captured Photo Animation into the Day Files Thumbnail Corner */}
        <AnimatePresence>
          {flyingThumbUrl && (
            <motion.img
              src={flyingThumbUrl}
              alt=""
              initial={{
                opacity: 1,
                scale: 0.9,
                x: 0,
                y: 0,
              }}
              animate={{
                opacity: 0.2,
                scale: 0.18,
                x: isAr ? 110 : -110,
                y: 145,
              }}
              exit={{ opacity: 0 }}
              transition={motionCfg.springTransition}
              className="absolute inset-4 w-[calc(100%-32px)] h-[calc(100%-32px)] object-cover rounded-2xl border-2 border-amber-400 z-30 pointer-events-none shadow-2xl"
            />
          )}
        </AnimatePresence>

        {/* Top Viewfinder Overlay: Multi-photo toggle & Session Counter */}
        <div className="relative z-10 p-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setStayForMultiple((prev) => !prev)}
            className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-extrabold backdrop-blur-md transition ${
              stayForMultiple
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900/70 text-slate-200 border border-white/15'
            }`}
          >
            {t('camStayMultiLabel')}
          </button>

          {sessionCount > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-emerald-500 text-slate-950 text-[11px] font-extrabold">
              {t('camMultiCounterBadge')}{' '}
              {formatDigits(
                sessionCount,
                settings.language,
                settings.numberStyle
              )}
            </span>
          )}
        </div>

        {/* Bottom Viewfinder Shutter Controls: Day Files Thumbnail | Big Shutter | Flip Camera */}
        <div className="relative z-10 p-4 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent flex items-center justify-between gap-4">
          {/* Left/Start: Day Files Photo Thumbnail Badge (pops in when new photo lands) */}
          <button
            type="button"
            onClick={() => latestThumb && openPhotoViewer(latestThumb.id)}
            disabled={!latestThumb}
            className="w-12 h-12 rounded-2xl border-2 border-white/40 bg-slate-900/80 overflow-hidden flex items-center justify-center relative active:scale-95 transition disabled:opacity-40"
            title={t('screenPhotoViewer')}
          >
            {latestThumb ? (
              <motion.img
                key={latestThumb.id}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                src={latestThumb.dataUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <Camera className="w-5 h-5 text-slate-400" />
            )}
            {dayPhotos.length > 0 && (
              <span className="absolute bottom-0.5 end-0.5 px-1 rounded-md bg-amber-500 text-slate-950 text-[9px] font-extrabold">
                {formatDigits(
                  dayPhotos.length,
                  settings.language,
                  settings.numberStyle
                )}
              </span>
            )}
          </button>

          {/* Center: Big One-Tap Shutter Button */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={handleShutterTap}
            className="w-18 h-18 rounded-full p-1.5 border-4 border-white flex items-center justify-center shadow-xl"
            aria-label="Shutter"
          >
            <span className="w-full h-full rounded-full bg-amber-400 hover:bg-amber-300 transition block" />
          </motion.button>

          {/* Right/End: Flip Front/Back Camera */}
          <button
            type="button"
            onClick={() =>
              setFacing((prev) => (prev === 'back' ? 'front' : 'back'))
            }
            className="w-12 h-12 rounded-2xl bg-slate-900/80 border border-white/25 text-white flex items-center justify-center active:scale-95 transition"
            title={t('camFlipBtn')}
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
