import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileAudio,
  Mic,
  Music,
  Play,
  Square,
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
  BUILT_IN_SOUNDS,
  getSoundDisplayName,
  playSoundPreview,
} from '../../core/clockUtils';
import { formatDigits } from '../../core/dateUtils';

type SoundTab = 'system' | 'file' | 'record';

export const SoundPickerScreen: React.FC = () => {
  const {
    settings,
    soundDraft,
    applySoundDraft,
    goBack,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stopPreviewRef = useRef<(() => void) | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [activeTab, setActiveTab] = useState<SoundTab>(
    soundDraft.soundType === 'file'
      ? 'file'
      : soundDraft.soundType === 'recording'
      ? 'record'
      : 'system'
  );
  const [selectedType, setSelectedType] = useState<
    'system' | 'file' | 'recording'
  >(soundDraft.soundType || 'system');
  const [selectedUri, setSelectedUri] = useState<string>(
    soundDraft.soundUri || 'gentle_chime'
  );
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordSeconds, setRecordSeconds] = useState<number>(0);
  const [micDenied, setMicDenied] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      if (stopPreviewRef.current) {
        stopPreviewRef.current();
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
    };
  }, []);

  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  const handlePreview = async (
    type: 'system' | 'file' | 'recording',
    uri: string
  ) => {
    if (stopPreviewRef.current) {
      stopPreviewRef.current();
    }
    const res = await playSoundPreview(type, uri, 85);
    stopPreviewRef.current = res.stop;
    if (res.usedFallback) {
      showToast(t('soundPickerFallbackToast'));
    }
  };

  const handleFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const wrappedUri = `name:${file.name}|${dataUrl}`;
      setSelectedType('file');
      setSelectedUri(wrappedUri);
      await handlePreview('file', wrappedUri);
    } catch {
      showToast(t('soundPickerFallbackToast'));
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStartRecording = async () => {
    setMicDenied(false);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicDenied(true);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(recordedChunksRef.current, {
          type: 'audio/webm',
        });
        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result || '');
          if (dataUrl) {
            setSelectedType('recording');
            setSelectedUri(dataUrl);
            await handlePreview('recording', dataUrl);
          }
        };
        reader.readAsDataURL(blob);
      };

      setRecordSeconds(0);
      setIsRecording(true);
      recorder.start();
    } catch {
      setMicDenied(true);
      setIsRecording(false);
    }
  };

  const handleStopRecording = () => {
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
    setIsRecording(false);
  };

  const handleApplyAndReturn = () => {
    if (stopPreviewRef.current) {
      stopPreviewRef.current();
    }
    applySoundDraft(selectedType, selectedUri);
    showToast(t('savedToast'));
    goBack();
  };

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
          {t('screenSoundPicker')}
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

      {/* Currently Selected Sound Banner */}
      <DesignCard className="p-3.5 flex items-center justify-between gap-2 bg-amber-500/10 border-amber-500/30">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('soundPickerCurrentLabel')}
          </p>
          <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate mt-0.5">
            {getSoundDisplayName(
              selectedType,
              selectedUri,
              settings.language
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => handlePreview(selectedType, selectedUri)}
          className="min-h-[38px] px-3 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shrink-0 active:scale-95 transition"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>{isAr ? 'معاينة' : 'Abspielen'}</span>
        </button>
      </DesignCard>

      {/* 3 Tabs: System Sounds | Phone Files | Record Your Own */}
      <DesignCard className="p-1.5">
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              {
                id: 'system',
                label: t('soundPickerTabSystem'),
                icon: Music,
              },
              {
                id: 'file',
                label: t('soundPickerTabFile'),
                icon: FileAudio,
              },
              {
                id: 'record',
                label: t('soundPickerTabRecord'),
                icon: Mic,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] rounded-xl px-2 py-1 flex items-center justify-center gap-1.5 text-xs transition ${
                  active
                    ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 font-extrabold'
                    : 'text-slate-600 dark:text-slate-400 font-bold'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </DesignCard>

      {/* TAB 1: Built-in System Sounds */}
      {activeTab === 'system' && (
        <DesignCard className="space-y-2">
          <SectionHeader title={t('soundPickerTabSystem')} />
          <div className="space-y-2">
            {BUILT_IN_SOUNDS.map((snd) => {
              const isSelected =
                selectedType === 'system' && selectedUri === snd.id;
              return (
                <button
                  key={snd.id}
                  type="button"
                  onClick={() => {
                    setSelectedType('system');
                    setSelectedUri(snd.id);
                    handlePreview('system', snd.id);
                  }}
                  className={`w-full min-h-[50px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 text-start transition active:scale-[0.99] ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500 text-slate-900 dark:text-slate-100 font-extrabold'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Play
                      className={`w-4 h-4 shrink-0 ${
                        isSelected
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-slate-400'
                      }`}
                    />
                    <span className="text-xs truncate">
                      {isAr ? snd.nameAr : snd.nameDe}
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

      {/* TAB 2: Phone Audio Files */}
      {activeTab === 'file' && (
        <DesignCard className="space-y-3">
          <SectionHeader title={t('soundPickerTabFile')} />

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleFileChosen}
            className="hidden"
          />

          <SecondaryButton
            onClick={() => fileInputRef.current?.click()}
            className="w-full"
          >
            <Upload className="w-4 h-4 text-amber-500" />
            <span>{t('soundPickerPickFileBtn')}</span>
          </SecondaryButton>

          {selectedType === 'file' && (
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200 truncate">
                {getSoundDisplayName('file', selectedUri, settings.language)}
              </span>
              <button
                type="button"
                onClick={() => handlePreview('file', selectedUri)}
                className="px-2.5 py-1 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold shrink-0"
              >
                {isAr ? 'تشغيل' : 'Test'}
              </button>
            </div>
          )}
        </DesignCard>
      )}

      {/* TAB 3: Record Your Own Voice Alarm Tone */}
      {activeTab === 'record' && (
        <DesignCard className="space-y-3 text-center">
          <SectionHeader title={t('soundPickerTabRecord')} />

          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t('soundPickerRecordingHint')}
          </p>

          {micDenied && (
            <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-2 text-start">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>{t('soundPickerMicDeniedWarn')}</span>
            </div>
          )}

          {isRecording ? (
            <div className="py-4 space-y-3">
              <div className="w-16 h-16 rounded-full bg-rose-500/20 border-2 border-rose-500 text-rose-500 flex items-center justify-center mx-auto animate-pulse">
                <Mic className="w-7 h-7" />
              </div>
              <p className="text-lg font-extrabold tabular-nums text-rose-500">
                {formatDigits(
                  `00:${String(recordSeconds).padStart(2, '0')}`,
                  settings.language,
                  settings.numberStyle
                )}
              </p>
              <button
                type="button"
                onClick={handleStopRecording}
                className="min-h-[48px] px-5 rounded-2xl bg-rose-500 text-white text-xs font-extrabold inline-flex items-center gap-2 active:scale-95 transition"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>{t('soundPickerRecordStopBtn')}</span>
              </button>
            </div>
          ) : (
            <SecondaryButton
              onClick={handleStartRecording}
              className="w-full"
            >
              <Mic className="w-4 h-4 text-amber-500" />
              <span>{t('soundPickerRecordStartBtn')}</span>
            </SecondaryButton>
          )}

          {selectedType === 'recording' && !isRecording && (
            <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200 truncate">
                {getSoundDisplayName(
                  'recording',
                  selectedUri,
                  settings.language
                )}
              </span>
              <button
                type="button"
                onClick={() => handlePreview('recording', selectedUri)}
                className="px-2.5 py-1 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold shrink-0"
              >
                {isAr ? 'تشغيل التسجيل' : 'Abspielen'}
              </button>
            </div>
          )}
        </DesignCard>
      )}

      <PrimaryButton onClick={handleApplyAndReturn} className="w-full">
        <Check className="w-4 h-4" />
        <span>{t('soundPickerApplyBtn')}</span>
      </PrimaryButton>
    </div>
  );
};
