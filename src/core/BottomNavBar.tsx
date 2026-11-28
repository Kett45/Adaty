import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUp,
  Calendar,
  Camera,
  Home,
  LayoutGrid,
  Lock,
  Mic,
  Square,
  Target,
  Trash2,
} from 'lucide-react';
import { useApp } from './AppContext';
import { ScreenRoute, VoiceNote } from '../data/models';
import {
  formatDigits,
  formatTodayHeaderDate,
  parseISODate,
} from './dateUtils';
import {
  createSimulatedVoiceNoteWavDataUrl,
  resolveCaptureTargetDate,
} from './mediaTimelineUtils';
import { getMotionConfig } from './animationSystem';

export const BottomNavBar: React.FC = () => {
  const {
    settings,
    currentScreen,
    selectedDate,
    navigate,
    openVoiceRecordingForContext,
    openQuickCameraForContext,
    openAudioPlayer,
    saveVoiceNote,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);

  // Telegram-style gesture state
  const [gestureState, setGestureState] = useState<
    'idle' | 'holding' | 'locked' | 'cancelling'
  >('idle');
  const [targetDateISO, setTargetDateISO] = useState<string>(selectedDate);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [dragDeltaY, setDragDeltaY] = useState<number>(0);
  const [dragDeltaX, setDragDeltaX] = useState<number>(0);
  const [waveBars, setWaveBars] = useState<number[]>([
    28, 45, 70, 35, 85, 50, 40, 75, 60, 30, 65, 45,
  ]);
  const [usedFallbackMic, setUsedFallbackMic] = useState<boolean>(false);

  const startPointRef = useRef<{ x: number; y: number; time: number } | null>(
    null
  );
  const holdTimerRef = useRef<number | null>(null);
  const tickIntervalRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recordStartTimeRef = useRef<number>(0);
  const targetDateRef = useRef<string>(selectedDate);

  const cleanupMediaStream = () => {
    if (tickIntervalRef.current) {
      window.clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
      cleanupMediaStream();
    };
  }, []);

  const startLiveRecordingSession = async (lockedTargetDate: string) => {
    recordStartTimeRef.current = Date.now();
    setElapsedMs(0);
    setUsedFallbackMic(false);
    audioChunksRef.current = [];

    // Start live timer & animated waveform ticks
    if (tickIntervalRef.current) window.clearInterval(tickIntervalRef.current);
    tickIntervalRef.current = window.setInterval(() => {
      setElapsedMs(Date.now() - recordStartTimeRef.current);
      setWaveBars((prev) =>
        prev.map(() => Math.floor(22 + Math.random() * 75))
      );
    }, 140);

    if (
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            audioChunksRef.current.push(ev.data);
          }
        };
        recorder.start(250);
      } catch {
        // Permission denied or mic unavailable in preview iframe -> use seamless WAV fallback
        setUsedFallbackMic(true);
      }
    } else {
      setUsedFallbackMic(true);
    }

    setTargetDateISO(lockedTargetDate);
  };

  const finalizeAndSaveRecording = async () => {
    const duration = Math.max(1000, Date.now() - recordStartTimeRef.current);
    const lockedDate = targetDateRef.current;

    let finalDataUrl = '';
    if (mediaRecorderRef.current && audioChunksRef.current.length > 0) {
      try {
        const blob = new Blob(audioChunksRef.current, {
          type: mediaRecorderRef.current.mimeType || 'audio/webm',
        });
        finalDataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = () => resolve('');
          reader.readAsDataURL(blob);
        });
      } catch {
        finalDataUrl = '';
      }
    }

    cleanupMediaStream();

    if (!finalDataUrl) {
      finalDataUrl = createSimulatedVoiceNoteWavDataUrl(duration);
    }

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');

    const newNote: VoiceNote = {
      id: `vnote_${Date.now()}`,
      date: lockedDate,
      title: `${t('voiceDefaultTitlePrefix')} ${hh}:${mm}:${ss}`,
      dataUrl: finalDataUrl,
      durationMs: duration,
      createdAt: now.toISOString(),
    };

    await saveVoiceNote(newNote);
    setGestureState('idle');
    setDragDeltaX(0);
    setDragDeltaY(0);

    showToast(t('micSavedToast'), {
      label: isAr ? 'تشغيل' : 'Abspielen',
      onAction: () => openAudioPlayer(newNote.id),
    });
  };

  const cancelRecordingSession = () => {
    cleanupMediaStream();
    setGestureState('idle');
    setDragDeltaX(0);
    setDragDeltaY(0);
    showToast(t('micCancelledToast'));
  };

  const handleMicPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (gestureState === 'locked') return;
    e.currentTarget.setPointerCapture(e.pointerId);

    const lockedTarget = resolveCaptureTargetDate(currentScreen, selectedDate);
    targetDateRef.current = lockedTarget;
    startPointRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
    };
    setDragDeltaX(0);
    setDragDeltaY(0);

    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      setGestureState('holding');
      startLiveRecordingSession(lockedTarget);
    }, 210);
  };

  const handleMicPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (gestureState !== 'holding' && gestureState !== 'cancelling') return;
    if (!startPointRef.current) return;

    const dy = e.clientY - startPointRef.current.y;
    const dx = e.clientX - startPointRef.current.x;
    setDragDeltaY(dy);
    setDragDeltaX(dx);

    // Slide up to lock (Hands-free)
    if (dy < -46) {
      setGestureState('locked');
      setDragDeltaX(0);
      setDragDeltaY(0);
      return;
    }

    // Slide sideways to cancel (shrinks into trash can)
    if (Math.abs(dx) > 58) {
      setGestureState('cancelling');
    } else if (gestureState === 'cancelling') {
      setGestureState('holding');
    }
  };

  const handleMicPointerUp = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    const startInfo = startPointRef.current;
    startPointRef.current = null;

    if (gestureState === 'idle') {
      // Very short tap (< 210ms): show hint toast AND open full VoiceRecordingScreen
      showToast(t('micHoldToRecordHint'));
      openVoiceRecordingForContext();
      return;
    }

    if (gestureState === 'locked') {
      // Stay locked hands-free until user taps Stop or Trash
      return;
    }

    if (gestureState === 'cancelling' || Math.abs(dragDeltaX) > 58) {
      cancelRecordingSession();
      return;
    }

    if (
      gestureState === 'holding' &&
      startInfo &&
      Date.now() - startInfo.time >= 210
    ) {
      finalizeAndSaveRecording();
    }
  };

  const isTabActive = (tab: 'home' | 'month' | 'goals' | 'more'): boolean => {
    if (tab === 'home') return currentScreen === 'home';
    if (tab === 'month')
      return ['month', 'week', 'day'].includes(currentScreen);
    if (tab === 'goals')
      return ['goals-list', 'goal-editor'].includes(currentScreen);
    return ![
      'home',
      'month',
      'week',
      'day',
      'goals-list',
      'goal-editor',
    ].includes(currentScreen);
  };

  const formatTimerSec = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    return formatDigits(
      `${mins}:${secs}`,
      settings.language,
      settings.numberStyle
    );
  };

  const targetDateFormatted = formatTodayHeaderDate(
    parseISODate(targetDateISO),
    settings.language,
    settings.numberStyle
  );

  const renderTabButton = (
    tabKey: 'home' | 'month' | 'goals' | 'more',
    targetRoute: ScreenRoute,
    label: string,
    IconComponent: React.ElementType
  ) => {
    const active = isTabActive(tabKey);
    return (
      <button
        type="button"
        onClick={() => navigate(targetRoute)}
        className={`min-h-[48px] min-w-[54px] px-1.5 flex flex-col items-center justify-center rounded-xl transition active:scale-95 ${
          active
            ? 'text-amber-600 dark:text-amber-400 font-bold'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 font-medium'
        }`}
      >
        <IconComponent className="w-5 h-5 shrink-0" />
        <span className="text-[10px] leading-tight mt-1 whitespace-nowrap truncate max-w-[64px]">
          {label}
        </span>
      </button>
    );
  };

  return (
    <>
      {/* Telegram-Style Floating Recording Overlay right above the Bottom Bar */}
      <AnimatePresence>
        {gestureState !== 'idle' && (
          <motion.div
            initial={
              motionCfg.tier === 'off'
                ? { opacity: 1 }
                : { opacity: 0, y: 24, scale: 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={motionCfg.springTransition}
            className="fixed bottom-[64px] left-3 right-3 z-50 max-w-md mx-auto rounded-3xl bg-slate-950/95 text-white border border-amber-500/40 shadow-2xl p-3.5 space-y-2.5 backdrop-blur-md"
          >
            {/* Top Row: Target Day Label + Lock status / Slide-up indicator */}
            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
              <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 truncate">
                {t('targetDayBadgeLabel')} {targetDateFormatted.weekday} ·{' '}
                {targetDateFormatted.dateText}
              </span>

              {gestureState === 'locked' ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مقفول' : 'Gesperrt'}</span>
                </span>
              ) : (
                <motion.span
                  animate={{ y: Math.min(0, dragDeltaY * 0.4) }}
                  className="inline-flex items-center gap-1 text-amber-300"
                >
                  <ArrowUp className="w-3.5 h-3.5 animate-bounce" />
                  <span>{t('micSlideUpToLock')}</span>
                </motion.span>
              )}
            </div>

            {/* Middle Row: Live Timer + Live Waveform Bars + Cancel /Trash State */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    gestureState === 'cancelling'
                      ? 'bg-rose-500'
                      : 'bg-rose-500 animate-ping'
                  }`}
                />
                <span className="text-sm font-extrabold tabular-nums">
                  {formatTimerSec(elapsedMs)}
                </span>
              </div>

              {/* Live Waveform Bars */}
              <div className="flex-1 h-7 flex items-center justify-center gap-1 overflow-hidden px-1">
                {waveBars.map((h, idx) => (
                  <span
                    key={idx}
                    className={`w-1 rounded-full transition-all duration-100 ${
                      gestureState === 'cancelling'
                        ? 'bg-rose-500/60'
                        : 'bg-amber-400'
                    }`}
                    style={{ height: `${Math.max(18, Math.min(100, h))}%` }}
                  />
                ))}
              </div>

              {/* Slide-to-cancel indicator OR Locked Stop & Save / Discard Buttons */}
              {gestureState === 'locked' ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={cancelRecordingSession}
                    className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white flex items-center justify-center transition"
                    title={t('cancelBtn')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={finalizeAndSaveRecording}
                    className="min-h-[36px] px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold flex items-center gap-1 shadow-md active:scale-95 transition"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>{t('saveBtn')}</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-300 shrink-0">
                  <Trash2
                    className={`w-4 h-4 transition-transform ${
                      gestureState === 'cancelling'
                        ? 'text-rose-400 scale-125'
                        : 'text-slate-400'
                    }`}
                  />
                  <span
                    className={
                      gestureState === 'cancelling'
                        ? 'text-rose-400 font-extrabold'
                        : ''
                    }
                  >
                    {t('micSlideToCancel')}
                  </span>
                </div>
              )}
            </div>

            {usedFallbackMic && (
              <p className="text-[10px] font-semibold text-amber-300/90 text-center">
                {t('micPermDeniedFallbackNote')}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <nav
        aria-label="Primary Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 h-[56px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 flex items-center justify-between max-w-5xl mx-auto"
      >
        {/* Left 2 Tabs: Home & Month */}
        <div className="flex items-center justify-around flex-1">
          {renderTabButton('home', 'home', t('navHome'), Home)}
          {renderTabButton('month', 'month', t('navMonth'), Calendar)}
        </div>

        {/* Center Action Cluster: Telegram-style Mic + Quick Camera beside it */}
        <div className="flex items-center gap-1.5 px-1.5 shrink-0">
          <motion.button
            type="button"
            onPointerDown={handleMicPointerDown}
            onPointerMove={handleMicPointerMove}
            onPointerUp={handleMicPointerUp}
            onPointerCancel={handleMicPointerUp}
            animate={
              gestureState === 'holding'
                ? { scale: 1.18 }
                : gestureState === 'cancelling'
                ? { scale: 0.78 }
                : { scale: 1 }
            }
            className={`w-11 h-11 rounded-2xl touch-none select-none shadow-md flex items-center justify-center transition-colors relative ${
              gestureState === 'cancelling'
                ? 'bg-rose-500 text-white shadow-rose-500/30'
                : gestureState !== 'idle'
                ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30 ring-4 ring-emerald-500/30'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
            }`}
            aria-label={t('screenVoiceRecording')}
            title={t('micHoldToRecordHint')}
          >
            {gestureState === 'cancelling' ? (
              <Trash2 className="w-5 h-5" />
            ) : gestureState === 'locked' ? (
              <Lock className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5 stroke-[2.2]" />
            )}
          </motion.button>

          {/* Quick Camera Button right beside the Mic Button */}
          <button
            type="button"
            onClick={openQuickCameraForContext}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/20 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center active:scale-95 transition"
            aria-label={t('screenQuickCamera')}
            title={t('camHint')}
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        {/* Right 2 Tabs: Goals & More */}
        <div className="flex items-center justify-around flex-1">
          {renderTabButton('goals', 'goals-list', t('navGoals'), Target)}
          {renderTabButton('more', 'more', t('navMore'), LayoutGrid)}
        </div>
      </nav>
    </>
  );
};
