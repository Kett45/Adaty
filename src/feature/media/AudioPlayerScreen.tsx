import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Download,
  Edit2,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import {
  formatDigits,
  formatTodayHeaderDate,
  parseISODate,
} from '../../core/dateUtils';

export const AudioPlayerScreen: React.FC = () => {
  const {
    settings,
    voiceNotes,
    viewingVoiceNoteId,
    ringingAlarmIds,
    goBack,
    openAudioPlayer,
    openDayScreen,
    renameVoiceNote,
    deleteVoiceNoteWithUndo,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';

  const currentNote = useMemo(() => {
    if (viewingVoiceNoteId) {
      const found = voiceNotes.find((v) => v.id === viewingVoiceNoteId);
      if (found) return found;
    }
    return voiceNotes[0] || null;
  }, [voiceNotes, viewingVoiceNoteId]);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(
    currentNote ? Math.max(1, Math.round(currentNote.durationMs / 1000)) : 1
  );
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);
  const [isRenaming, setIsRenaming] = useState<boolean>(false);
  const [titleDraft, setTitleDraft] = useState<string>(
    currentNote?.title || ''
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (currentNote) {
      setTitleDraft(currentNote.title);
      setDurationSec(Math.max(1, Math.round(currentNote.durationMs / 1000)));
      setCurrentTimeSec(0);
      setIsPlaying(false);
    }
  }, [currentNote]);

  // Pause audio automatically if an alarm rings
  useEffect(() => {
    if (ringingAlarmIds.length > 0 && audioRef.current && isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [ringingAlarmIds, isPlaying]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        audio.playbackRate = playbackRate;
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const handleSeekBy = (deltaSec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = Math.max(
      0,
      Math.min(durationSec, (audio.currentTime || 0) + deltaSec)
    );
    audio.currentTime = next;
    setCurrentTimeSec(next);
  };

  const cycleRate = () => {
    const nextRate: 1 | 1.5 | 2 =
      playbackRate === 1 ? 1.5 : playbackRate === 1.5 ? 2 : 1;
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const formatSec = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return formatDigits(
      `${mm}:${ss}`,
      settings.language,
      settings.numberStyle
    );
  };

  // Static deterministic waveform bars for the current voice note
  const waveformBars = useMemo(() => {
    const seed = currentNote?.id || 'default';
    const bars: number[] = [];
    for (let i = 0; i < 28; i++) {
      const code = seed.charCodeAt(i % seed.length) || 50;
      const val = 24 + ((code * (i + 3) * 17) % 72);
      bars.push(val);
    }
    return bars;
  }, [currentNote?.id]);

  if (!currentNote) {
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
            {t('screenAudioPlayer')}
          </span>
          <span className="w-9" />
        </DesignCard>

        <DesignCard className="py-8 px-4 text-center space-y-2">
          <Headphones className="w-8 h-8 text-amber-500 mx-auto" />
          <p className="text-xs font-bold text-slate-500">
            {t('voiceEmptyDay')}
          </p>
        </DesignCard>
      </div>
    );
  }

  const noteDateHeader = formatTodayHeaderDate(
    parseISODate(currentNote.date),
    settings.language,
    settings.numberStyle
  );
  const progressFraction =
    durationSec > 0 ? Math.min(1, currentTimeSec / durationSec) : 0;

  const sameDayNotes = voiceNotes.filter((v) => v.date === currentNote.date);

  return (
    <div className="space-y-4">
      <audio
        ref={audioRef}
        src={currentNote.dataUrl}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setDurationSec(d);
          }
        }}
        onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTimeSec(0);
        }}
      />

      {/* Top Navigation Header */}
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
          onClick={() => openDayScreen(currentNote.date)}
          className="text-xs font-extrabold text-amber-600 dark:text-amber-400 flex items-center gap-1"
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>
            {noteDateHeader.weekday} · {noteDateHeader.dateText}
          </span>
        </button>

        <button
          type="button"
          onClick={async () => {
            await deleteVoiceNoteWithUndo(currentNote.id);
            goBack();
          }}
          className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center"
          title={t('deleteBtn')}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </DesignCard>

      {/* Main Audio Player Card */}
      <DesignCard className="p-4 space-y-4">
        {/* Editable Title */}
        <div className="flex items-center justify-between gap-2">
          {isRenaming ? (
            <div className="flex items-center gap-1.5 flex-1">
              <input
                type="text"
                dir="auto"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="flex-1 min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-amber-500 text-xs font-extrabold focus:outline-none"
              />
              <button
                type="button"
                onClick={async () => {
                  await renameVoiceNote(currentNote.id, titleDraft);
                  setIsRenaming(false);
                }}
                className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center"
              >
                <Check className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          ) : (
            <>
              <div className="min-w-0">
                <h1
                  dir="auto"
                  className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate"
                >
                  {currentNote.title}
                </h1>
                <p className="text-[11px] font-semibold text-slate-500">
                  {noteDateHeader.dateText}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRenaming(true)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Interactive Waveform Scrubber */}
        <div className="space-y-1.5">
          <div className="h-16 rounded-2xl bg-slate-950 px-3 py-2 flex items-center justify-between gap-1">
            {waveformBars.map((h, idx) => {
              const barFrac = idx / waveformBars.length;
              const passed = barFrac <= progressFraction;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (audioRef.current) {
                      const nextTime = barFrac * durationSec;
                      audioRef.current.currentTime = nextTime;
                      setCurrentTimeSec(nextTime);
                    }
                  }}
                  className={`flex-1 rounded-full transition-colors ${
                    passed ? 'bg-amber-400' : 'bg-slate-700 hover:bg-slate-500'
                  }`}
                  style={{ height: `${h}%` }}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs font-extrabold tabular-nums text-slate-500 dark:text-slate-400 px-1">
            <span>{formatSec(currentTimeSec)}</span>
            <span>{formatSec(durationSec)}</span>
          </div>
        </div>

        {/* Transport Controls: -5s | Play/Pause | +5s | Speed | Download */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={cycleRate}
            className="min-h-[42px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold text-amber-600 dark:text-amber-400"
          >
            {formatDigits(
              `${playbackRate}x`,
              settings.language,
              settings.numberStyle
            )}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSeekBy(-5)}
              className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
              title="-5s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <PrimaryButton
              onClick={togglePlay}
              className="w-14 h-14 rounded-2xl !p-0 flex items-center justify-center"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current" />
              )}
            </PrimaryButton>

            <button
              type="button"
              onClick={() => handleSeekBy(5)}
              className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 active:scale-95 transition"
              title="+5s"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <a
            href={currentNote.dataUrl}
            download={`${currentNote.title}.wav`}
            className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200"
            title={isAr ? 'تنزيل التسجيل' : 'Herunterladen'}
          >
            <Download className="w-4 h-4" />
          </a>
        </div>
      </DesignCard>

      {/* Other Recordings from the Same Day */}
      {sameDayNotes.length > 1 && (
        <DesignCard className="space-y-2">
          <SectionHeader
            title={
              isAr
                ? 'تسجيلات أخرى في نفس اليوم'
                : 'Weitere Aufnahmen dieses Tages'
            }
          />
          <div className="space-y-1.5">
            {sameDayNotes.map((vn) => (
              <button
                key={vn.id}
                type="button"
                onClick={() => openAudioPlayer(vn.id)}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between text-start transition ${
                  vn.id === currentNote.id
                    ? 'bg-amber-500/15 border border-amber-500/40 font-extrabold'
                    : 'bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100'
                }`}
              >
                <span className="text-xs truncate">{vn.title}</span>
                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {formatSec(Math.round(vn.durationMs / 1000))}
                </span>
              </button>
            ))}
          </div>
        </DesignCard>
      )}
    </div>
  );
};
