import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  Edit2,
  Lock,
  Mic,
  Play,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  SectionHeader,
} from '../../core/DesignSystem';
import {
  formatDigits,
  formatTodayHeaderDate,
  parseISODate,
} from '../../core/dateUtils';
import { readFileAsDataUrl } from '../../core/calendarUtils';
import { createSimulatedVoiceNoteWavDataUrl } from '../../core/mediaTimelineUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { VoiceNote } from '../../data/models';

export const VoiceRecordingScreen: React.FC = () => {
  const {
    settings,
    voiceNotes,
    captureTargetDate,
    goBack,
    openAudioPlayer,
    openDayScreen,
    saveVoiceNote,
    renameVoiceNote,
    deleteVoiceNoteWithUndo,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);

  const [targetDate, setTargetDate] = useState<string>(captureTargetDate);
  const [gestureState, setGestureState] = useState<
    'idle' | 'holding' | 'locked' | 'cancelling'
  >('idle');
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [dragDeltaY, setDragDeltaY] = useState<number>(0);
  const [dragDeltaX, setDragDeltaX] = useState<number>(0);
  const [waveBars, setWaveBars] = useState<number[]>([
    24, 42, 68, 35, 80, 52, 38, 72, 60, 30, 64, 48, 34, 76, 54, 40,
  ]);
  const [usedFallbackMic, setUsedFallbackMic] = useState<boolean>(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>('');

  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const tickIntervalRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const recordStartTimeRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTargetDate(captureTargetDate);
  }, [captureTargetDate]);

  const cleanupRecording = () => {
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
    return () => cleanupRecording();
  }, []);

  const startRecording = async (initialMode: 'holding' | 'locked') => {
    setGestureState(initialMode);
    setElapsedMs(0);
    setUsedFallbackMic(false);
    recordStartTimeRef.current = Date.now();
    audioChunksRef.current = [];

    if (tickIntervalRef.current) window.clearInterval(tickIntervalRef.current);
    tickIntervalRef.current = window.setInterval(() => {
      setElapsedMs(Date.now() - recordStartTimeRef.current);
      setWaveBars((prev) =>
        prev.map(() => Math.floor(20 + Math.random() * 78))
      );
    }, 130);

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
        setUsedFallbackMic(true);
      }
    } else {
      setUsedFallbackMic(true);
    }
  };

  const stopAndSave = async () => {
    const duration = Math.max(1000, Date.now() - recordStartTimeRef.current);
    let dataUrl = '';

    if (mediaRecorderRef.current && audioChunksRef.current.length > 0) {
      try {
        const blob = new Blob(audioChunksRef.current, {
          type: mediaRecorderRef.current.mimeType || 'audio/webm',
        });
        dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result || ''));
          reader.onerror = () => resolve('');
          reader.readAsDataURL(blob);
        });
      } catch {
        dataUrl = '';
      }
    }

    cleanupRecording();

    if (!dataUrl) {
      dataUrl = createSimulatedVoiceNoteWavDataUrl(duration);
    }

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');

    const newNote: VoiceNote = {
      id: `vnote_${Date.now()}`,
      date: targetDate,
      title: `${t('voiceDefaultTitlePrefix')} ${hh}:${mm}:${ss}`,
      dataUrl,
      durationMs: duration,
      createdAt: now.toISOString(),
    };

    await saveVoiceNote(newNote);
    setGestureState('idle');
    setDragDeltaX(0);
    setDragDeltaY(0);
    showToast(t('micSavedToast'));
  };

  const cancelRecording = () => {
    cleanupRecording();
    setGestureState('idle');
    setDragDeltaX(0);
    setDragDeltaY(0);
    showToast(t('micCancelledToast'));
  };

  const handlePadPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (gestureState === 'locked') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startPointRef.current = { x: e.clientX, y: e.clientY };
    setDragDeltaX(0);
    setDragDeltaY(0);
    startRecording('holding');
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (gestureState !== 'holding' && gestureState !== 'cancelling') return;
    if (!startPointRef.current) return;
    const dy = e.clientY - startPointRef.current.y;
    const dx = e.clientX - startPointRef.current.x;
    setDragDeltaY(dy);
    setDragDeltaX(dx);

    if (dy < -45) {
      setGestureState('locked');
      setDragDeltaX(0);
      setDragDeltaY(0);
      return;
    }

    if (Math.abs(dx) > 55) {
      setGestureState('cancelling');
    } else if (gestureState === 'cancelling') {
      setGestureState('holding');
    }
  };

  const handlePadPointerUp = () => {
    startPointRef.current = null;
    if (gestureState === 'locked') return;
    if (gestureState === 'cancelling' || Math.abs(dragDeltaX) > 55) {
      cancelRecording();
      return;
    }
    if (gestureState === 'holding') {
      stopAndSave();
    }
  };

  const handleImportAudioFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const now = new Date();
      const newNote: VoiceNote = {
        id: `vnote_${Date.now()}`,
        date: targetDate,
        title: file.name.replace(/\.[^/.]+$/, '') || t('voiceDefaultTitlePrefix'),
        dataUrl,
        durationMs: 12000,
        createdAt: now.toISOString(),
      };
      await saveVoiceNote(newNote);
      showToast(t('micSavedToast'));
    } catch {
      // ignore
    }
    e.target.value = '';
  };

  const dayVoiceNotes = useMemo(
    () => voiceNotes.filter((v) => v.date === targetDate),
    [voiceNotes, targetDate]
  );

  const targetDateFormatted = formatTodayHeaderDate(
    parseISODate(targetDate),
    settings.language,
    settings.numberStyle
  );

  const formatDuration = (ms: number) => {
    const totalSec = Math.max(1, Math.round(ms / 1000));
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    return formatDigits(
      `${mins}:${secs}`,
      settings.language,
      settings.numberStyle
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Bar with Back & Target Day Badge */}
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

        <div className="text-center min-w-0">
          <h1 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
            {t('screenVoiceRecording')}
          </h1>
          <button
            type="button"
            onClick={() => openDayScreen(targetDate)}
            className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 inline-flex items-center gap-1"
          >
            <Calendar className="w-3 h-3" />
            <span>
              {t('targetDayBadgeLabel')} {targetDateFormatted.weekday}{' '}
              {targetDateFormatted.dateText}
            </span>
          </button>
        </div>

        <input
          type="date"
          value={targetDate}
          onChange={(e) => e.target.value && setTargetDate(e.target.value)}
          className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold px-1.5 cursor-pointer"
          title={isAr ? 'تغيير اليوم المستهدف' : 'Ziel-Tag ändern'}
        />
      </DesignCard>

      {/* Telegram-Style Interactive Voice Studio Card */}
      <DesignCard className="p-4 text-center space-y-4 relative overflow-hidden">
        <div className="flex items-center justify-between text-xs font-extrabold">
          <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
            {t('targetDayBadgeLabel')} {targetDateFormatted.dateText}
          </span>
          <span className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
            {formatDuration(elapsedMs)}
          </span>
        </div>

        {/* Live Waveform Visualizer */}
        <div className="h-16 rounded-2xl bg-slate-950 px-3 py-2 flex items-center justify-center gap-1.5">
          {waveBars.map((h, i) => (
            <span
              key={i}
              className={`w-1.5 rounded-full transition-all duration-100 ${
                gestureState === 'cancelling'
                  ? 'bg-rose-500'
                  : gestureState !== 'idle'
                  ? 'bg-amber-400'
                  : 'bg-slate-700'
              }`}
              style={{
                height:
                  gestureState === 'idle'
                    ? '24%'
                    : `${Math.max(18, Math.min(100, h))}%`,
              }}
            />
          ))}
        </div>

        {/* Gesture Instructions / Status */}
        <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-500 dark:text-slate-400 px-1">
          <span
            className={
              gestureState === 'cancelling'
                ? 'text-rose-500 font-extrabold'
                : ''
            }
          >
            {t('micSlideToCancel')}
          </span>
          <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
            <ArrowUp className="w-3.5 h-3.5" />
            {t('micSlideUpToLock')}
          </span>
        </div>

        {/* Main Telegram-Style Hold Button OR Locked Hands-Free Controls */}
        {gestureState === 'locked' ? (
          <div className="space-y-3 pt-1">
            <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1.5">
              <Lock className="w-4 h-4" />
              <span>{t('micLockedHandsFree')}</span>
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={cancelRecording}
                className="min-h-[48px] px-4 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t('cancelBtn')}</span>
              </button>
              <button
                type="button"
                onClick={stopAndSave}
                className="min-h-[48px] px-6 rounded-2xl bg-emerald-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-md active:scale-95 transition"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>{t('saveBtn')}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <motion.button
              type="button"
              onPointerDown={handlePadPointerDown}
              onPointerMove={handlePadPointerMove}
              onPointerUp={handlePadPointerUp}
              onPointerCancel={handlePadPointerUp}
              animate={
                gestureState === 'holding'
                  ? {
                      scale: 1.15,
                      y: Math.max(-40, Math.min(0, dragDeltaY * 0.4)),
                      x: Math.max(-55, Math.min(55, dragDeltaX * 0.4)),
                    }
                  : gestureState === 'cancelling'
                  ? { scale: 0.78 }
                  : { scale: 1, x: 0, y: 0 }
              }
              transition={motionCfg.springTransition}
              className={`w-20 h-20 rounded-3xl touch-none select-none flex items-center justify-center shadow-xl transition-colors ${
                gestureState === 'cancelling'
                  ? 'bg-rose-500 text-white'
                  : gestureState === 'holding'
                  ? 'bg-emerald-500 text-slate-950 ring-8 ring-emerald-500/25'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              }`}
            >
              {gestureState === 'cancelling' ? (
                <Trash2 className="w-8 h-8" />
              ) : (
                <Mic className="w-8 h-8 stroke-[2.2]" />
              )}
            </motion.button>

            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {t('micHoldToRecordHint')}
            </p>

            {/* Quick Hands-Free Start Button & Audio File Upload Fallback */}
            <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
              <button
                type="button"
                onClick={() => startRecording('locked')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 active:scale-95 transition"
              >
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                <span>
                  {isAr ? 'تسجيل حر بدون ضغط مطول' : 'Freihand-Aufnahme starten'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 active:scale-95 transition"
              >
                <Upload className="w-3.5 h-3.5 text-amber-500" />
                <span>{isAr ? 'إرفاق ملف صوتي' : 'Audiodatei'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                onChange={handleImportAudioFile}
                className="hidden"
              />
            </div>
          </div>
        )}

        {usedFallbackMic && (
          <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
            {t('micPermDeniedFallbackNote')}
          </p>
        )}
      </DesignCard>

      {/* List of Voice Notes for Target Day */}
      <DesignCard className="space-y-2.5">
        <SectionHeader
          title={`${t('dayFilesFilterVoice')} (${formatDigits(
            dayVoiceNotes.length,
            settings.language,
            settings.numberStyle
          )})`}
        />

        {dayVoiceNotes.length === 0 ? (
          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 text-center py-4">
            {t('voiceEmptyDay')}
          </p>
        ) : (
          <div className="space-y-2">
            {dayVoiceNotes.map((vn) => (
              <div
                key={vn.id}
                className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 p-2.5 flex items-center justify-between gap-2"
              >
                {editingNoteId === vn.id ? (
                  <div className="flex items-center gap-1.5 flex-1">
                    <input
                      type="text"
                      dir="auto"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      placeholder={t('voiceRenamePlaceholder')}
                      className="flex-1 min-h-[36px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-500 text-xs font-bold focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await renameVoiceNote(vn.id, renameDraft);
                        setEditingNoteId(null);
                      }}
                      className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center"
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAudioPlayer(vn.id)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-start"
                  >
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4 fill-current" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        dir="auto"
                        className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate"
                      >
                        {vn.title}
                      </p>
                      <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        {formatDuration(vn.durationMs)}
                      </p>
                    </div>
                  </button>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteId(vn.id);
                      setRenameDraft(vn.title);
                    }}
                    className="w-8 h-8 rounded-xl text-slate-400 hover:text-amber-500 flex items-center justify-center"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteVoiceNoteWithUndo(vn.id)}
                    className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </DesignCard>
    </div>
  );
};
