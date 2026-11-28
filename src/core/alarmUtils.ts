import {
  Alarm,
  FirstDayOfWeek,
  Language,
  NumberStyle,
  TimeFormatStyle,
} from '../data/models';
import {
  BUILT_IN_SOUNDS,
  extractDataUrlFromSoundUri,
} from './clockUtils';
import {
  formatDigits,
  formatTimeDisplay,
  formatTodayHeaderDate,
  getOrderedWeekdays,
} from './dateUtils';

export const ALARM_EMOJIS = [
  '⏰',
  '☀️',
  '🚿',
  '🕌',
  '📚',
  '💪',
  '💧',
  '💊',
  '☕',
  '🏃',
  '🌙',
  '✨',
] as const;

export interface AlarmRuntimeExtended extends Alarm {
  snoozedUntilMs?: number;
  currentSnoozeStep?: number;
  lastFiredMinuteKey?: string;
}

export function getNextAlarmRingTimestamp(
  alarm: AlarmRuntimeExtended,
  now: Date
): number | null {
  if (!alarm.enabled) return null;

  if (alarm.snoozedUntilMs && alarm.snoozedUntilMs > now.getTime()) {
    return alarm.snoozedUntilMs;
  }

  const [hStr, mStr] = (alarm.time || '07:00').split(':');
  const targetH = Math.max(0, Math.min(23, Number(hStr) || 0));
  const targetM = Math.max(0, Math.min(59, Number(mStr) || 0));

  if (!alarm.daysOfWeek || alarm.daysOfWeek.length === 0) {
    if (alarm.skipNext) return null;
    const candidate = new Date(now);
    candidate.setHours(targetH, targetM, 0, 0);
    if (candidate.getTime() <= now.getTime()) {
      candidate.setDate(candidate.getDate() + 1);
    }
    return candidate.getTime();
  }

  const activeSet = new Set(alarm.daysOfWeek);
  let occurrencesFound = 0;
  const neededOccurrence = alarm.skipNext ? 2 : 1;

  for (let offset = 0; offset <= 14; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(targetH, targetM, 0, 0);

    if (candidate.getTime() <= now.getTime()) {
      continue;
    }

    if (activeSet.has(candidate.getDay())) {
      occurrencesFound++;
      if (occurrencesFound === neededOccurrence) {
        return candidate.getTime();
      }
    }
  }

  return null;
}

export function getSoonestAlarmSummary(
  alarms: AlarmRuntimeExtended[],
  now: Date,
  lang: Language,
  numberStyle: NumberStyle = 'auto',
  timeFormat: TimeFormatStyle = 'auto'
): {
  alarm: AlarmRuntimeExtended | null;
  nextTimestamp: number | null;
  countdownText: string;
  dateTimeSubtitle: string;
} {
  let bestAlarm: AlarmRuntimeExtended | null = null;
  let bestTs: number | null = null;

  for (const a of alarms) {
    const ts = getNextAlarmRingTimestamp(a, now);
    if (ts !== null && (bestTs === null || ts < bestTs)) {
      bestTs = ts;
      bestAlarm = a;
    }
  }

  if (!bestAlarm || bestTs === null) {
    return {
      alarm: null,
      nextTimestamp: null,
      countdownText:
        lang === 'ar'
          ? 'لا توجد منبهات مفعّلة حالياً'
          : 'Keine aktiven Wecker',
      dateTimeSubtitle:
        lang === 'ar'
          ? 'أضف منبهاً جديداً أو فعّل أحد منبهاتك'
          : 'Füge einen neuen Wecker hinzu oder aktiviere einen vorhandenen',
    };
  }

  const diffMs = Math.max(0, bestTs - now.getTime());
  const totalMinutes = Math.max(1, Math.ceil(diffMs / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) {
    const dStr = formatDigits(days, lang, numberStyle);
    parts.push(
      lang === 'ar'
        ? `${dStr} يوم`
        : `${dStr} ${days === 1 ? 'Tag' : 'Tagen'}`
    );
  }
  if (hours > 0) {
    const hStr = formatDigits(hours, lang, numberStyle);
    parts.push(
      lang === 'ar'
        ? `${hStr} ساعة`
        : `${hStr} ${hours === 1 ? 'Stunde' : 'Stunden'}`
    );
  }
  if (minutes > 0 || parts.length === 0) {
    const mStr = formatDigits(minutes, lang, numberStyle);
    parts.push(
      lang === 'ar'
        ? `${mStr} دقيقة`
        : `${mStr} ${minutes === 1 ? 'Minute' : 'Minuten'}`
    );
  }

  const joined =
    lang === 'ar' ? parts.join(' و ') : parts.join(' und ');
  const countdownText =
    lang === 'ar'
      ? `المنبه القادم بعد ${joined}`
      : `Nächster Wecker in ${joined}`;

  const ringDate = new Date(bestTs);
  const dateInfo = formatTodayHeaderDate(ringDate, lang, numberStyle);
  const timeStr = formatTimeDisplay(ringDate, lang, timeFormat, numberStyle);
  const labelSuffix = bestAlarm.label
    ? ` · ${bestAlarm.emoji || '⏰'} ${bestAlarm.label}`
    : '';
  const dateTimeSubtitle = `${dateInfo.weekday}، ${dateInfo.dateText} — ${timeStr}${labelSuffix}`;

  return {
    alarm: bestAlarm,
    nextTimestamp: bestTs,
    countdownText,
    dateTimeSubtitle,
  };
}

export function formatAlarmRepeatSummary(
  daysOfWeek: number[],
  firstDay: FirstDayOfWeek,
  lang: Language
): string {
  if (!daysOfWeek || daysOfWeek.length === 0) {
    return lang === 'ar' ? 'مرة واحدة' : 'Einmalig';
  }
  if (daysOfWeek.length === 7) {
    return lang === 'ar' ? 'يومياً' : 'Täglich';
  }

  const set = new Set(daysOfWeek);
  const isMonToFri =
    daysOfWeek.length === 5 &&
    [1, 2, 3, 4, 5].every((d) => set.has(d));
  if (isMonToFri) {
    return lang === 'ar' ? 'أيام العمل (الإثنين–الجمعة)' : 'Werktags (Mo–Fr)';
  }
  const isSunToThu =
    daysOfWeek.length === 5 &&
    [0, 1, 2, 3, 4].every((d) => set.has(d));
  if (isSunToThu) {
    return lang === 'ar' ? 'أيام العمل (الأحد–الخميس)' : 'So–Do';
  }
  const isFriSat =
    daysOfWeek.length === 2 && set.has(5) && set.has(6);
  if (isFriSat) {
    return lang === 'ar' ? 'عطلة نهاية الأسبوع (الجمعة والسبت)' : 'Fr & Sa';
  }
  const isSatSun =
    daysOfWeek.length === 2 && set.has(6) && set.has(0);
  if (isSatSun) {
    return lang === 'ar' ? 'السبت والأحد' : 'Wochenende (Sa & So)';
  }

  const ordered = getOrderedWeekdays(firstDay, lang);
  return ordered
    .filter((w) => set.has(w.index))
    .map((w) => w.short)
    .join('، ');
}

/**
 * Web Audio API & HTMLAudioElement synthesizer for alarm/timer ringing
 * with custom audio file/recording support, automatic fallback on missing/corrupt audio,
 * gradual volume ramp, and vibration loop.
 */
export class AlarmSoundSynthesizer {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private timerId: number | null = null;
  private vibrateId: number | null = null;
  private currentGain = 0.2;

  public start(options: {
    volume: number; // 10..100
    gradualVolume: boolean;
    vibration: boolean;
    soundType?: 'system' | 'file' | 'recording';
    soundUri?: string;
    onFallbackUsed?: () => void;
  }): void {
    this.stop();

    const targetVolume = Math.max(
      0.08,
      Math.min(1, (options.volume || 80) / 100)
    );
    this.currentGain = options.gradualVolume ? 0.1 : targetVolume;

    const sType = options.soundType || 'system';
    const sUri = options.soundUri || 'gentle_chime';

    // 1. Check if custom audio file or recording is requested
    if (sType === 'file' || sType === 'recording') {
      const dataUrl = extractDataUrlFromSoundUri(sUri);
      if (dataUrl && dataUrl.startsWith('data:audio')) {
        try {
          const audio = new Audio(dataUrl);
          audio.loop = true;
          audio.volume = this.currentGain;
          this.audioEl = audio;

          audio.play().catch(() => {
            this.audioEl = null;
            if (options.onFallbackUsed) options.onFallbackUsed();
            this.startWebAudioLoop('gentle_chime', targetVolume, options.gradualVolume);
          });

          if (options.gradualVolume) {
            this.timerId = window.setInterval(() => {
              if (this.audioEl && this.currentGain < targetVolume) {
                this.currentGain = Math.min(
                  targetVolume,
                  this.currentGain + 0.08
                );
                this.audioEl.volume = this.currentGain;
              }
            }, 1800);
          }

          this.startVibrationLoop(options.vibration);
          return;
        } catch {
          this.audioEl = null;
        }
      }
      // Missing or deleted custom audio -> notify & fall back to system sound
      if (options.onFallbackUsed) {
        options.onFallbackUsed();
      }
    }

    // 2. Built-in Web Audio melodic loop
    this.startWebAudioLoop(sUri, targetVolume, options.gradualVolume);
    this.startVibrationLoop(options.vibration);
  }

  private startWebAudioLoop(
    soundId: string,
    targetVolume: number,
    gradualVolume: boolean
  ): void {
    const preset =
      BUILT_IN_SOUNDS.find((s) => s.id === soundId) || BUILT_IN_SOUNDS[0];

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    } catch {
      this.ctx = null;
    }

    const playChimeBurst = () => {
      if (!this.ctx) return;
      try {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
        const now = this.ctx.currentTime;
        const stepSec = (preset.tempoMs || 140) / 1000;

        preset.notes.forEach((freq, idx) => {
          if (!this.ctx) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = preset.waveType;
          osc.frequency.setValueAtTime(freq, now + idx * stepSec);

          const maxG =
            preset.waveType === 'square'
              ? this.currentGain * 0.35
              : this.currentGain;
          gain.gain.setValueAtTime(0.001, now + idx * stepSec);
          gain.gain.exponentialRampToValueAtTime(
            maxG,
            now + idx * stepSec + 0.04
          );
          gain.gain.exponentialRampToValueAtTime(
            0.001,
            now + idx * stepSec + 0.35
          );

          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now + idx * stepSec);
          osc.stop(now + idx * stepSec + 0.38);
        });

        if (gradualVolume && this.currentGain < targetVolume) {
          this.currentGain = Math.min(targetVolume, this.currentGain + 0.08);
        }
      } catch {
        // ignore audio errors
      }
    };

    playChimeBurst();
    this.timerId = window.setInterval(playChimeBurst, 1800);
  }

  private startVibrationLoop(vibration: boolean): void {
    if (
      vibration &&
      typeof navigator !== 'undefined' &&
      navigator.vibrate
    ) {
      const pulse = () => {
        try {
          navigator.vibrate([350, 200, 350]);
        } catch {
          // ignore
        }
      };
      pulse();
      this.vibrateId = window.setInterval(pulse, 2000);
    }
  }

  public stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.vibrateId !== null) {
      window.clearInterval(this.vibrateId);
      this.vibrateId = null;
    }
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.audioEl = null;
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(0);
      } catch {
        // ignore
      }
    }
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        // ignore
      }
      this.ctx = null;
    }
  }
}
