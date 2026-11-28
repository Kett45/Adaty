import { AppSettings, ScreenRoute, Slot } from '../data/models';
import { parseISODate, toISODate } from './dateUtils';

/**
 * Target-Day Rule for both Mic and Camera:
 * If the user is currently on the Day screen, attach the recording/photo to that open date (`selectedDate`).
 * On any other screen, attach it to Today (`toISODate(new Date())`).
 */
export function resolveCaptureTargetDate(
  currentScreen: ScreenRoute,
  selectedDate: string
): string {
  if (currentScreen === 'day' && selectedDate) {
    return selectedDate;
  }
  return toISODate(new Date());
}

/**
 * Converts HH:mm string into minutes since midnight (0..1440).
 */
export function hhmmToMinutes(hhmm: string, fallback = 0): number {
  if (!hhmm || !hhmm.includes(':')) return fallback;
  const [hStr, mStr] = hhmm.split(':');
  const h = Math.max(0, Math.min(23, Number(hStr) || 0));
  const m = Math.max(0, Math.min(59, Number(mStr) || 0));
  return h * 60 + m;
}

export interface TimelineInterval {
  startMin: number; // 0..1440
  endMin: number;   // 0..1440
  type: 'sleep' | 'passed' | 'waking';
}

export interface TimelineSlotMarker {
  id: string;
  nameAr: string;
  nameDe: string;
  time: string;
  minutes: number;
  percent: number;
  isPassed: boolean;
}

export interface DayTimelineModel {
  sleepHHMM: string;
  wakeHHMM: string;
  nowMinutes: number;
  percentPassed: number;
  minutesLeft: number;
  hoursLeftPart: number;
  minsLeftPart: number;
  isCurrentlySleeping: boolean;
  intervals: TimelineInterval[];
  slotMarkers: TimelineSlotMarker[];
}

/**
 * Builds the 24-hour Day Timeline model for a given dateISO, current time, settings, and slots.
 * Handles sleep crossing midnight (e.g. 23:00 -> 06:30) as well as same-day sleep intervals.
 */
export function computeDayTimelineModel(
  dateISO: string,
  now: Date,
  settings: AppSettings,
  slots: Slot[]
): DayTimelineModel {
  const todayISO = toISODate(now);
  const dt = parseISODate(dateISO);
  const weekday = dt.getDay(); // 0 = Sun .. 6 = Sat

  const weekdayCustom = settings.perWeekdaySleep?.[weekday];
  const sleepHHMM = weekdayCustom?.sleep || settings.defaultSleepTime || '23:00';
  const wakeHHMM = weekdayCustom?.wake || settings.defaultWakeTime || '06:30';

  const sleepMin = hhmmToMinutes(sleepHHMM, 23 * 60);
  const wakeMin = hhmmToMinutes(wakeHHMM, 6 * 60 + 30);

  let nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (dateISO < todayISO) {
    nowMinutes = 1440;
  } else if (dateISO > todayISO) {
    nowMinutes = 0;
  }

  const percentPassed = Math.max(
    0,
    Math.min(100, Math.round((nowMinutes / 1440) * 100))
  );
  const minutesLeft = Math.max(0, 1440 - nowMinutes);
  const hoursLeftPart = Math.floor(minutesLeft / 60);
  const minsLeftPart = minutesLeft % 60;

  // Determine if a minute [m] is within sleep hours
  const isSleepMinute = (m: number): boolean => {
    if (sleepMin === wakeMin) return false;
    if (sleepMin > wakeMin) {
      // Crosses midnight: [0..wakeMin) and [sleepMin..1440)
      return m < wakeMin || m >= sleepMin;
    }
    // Same-day sleep: [sleepMin..wakeMin)
    return m >= sleepMin && m < wakeMin;
  };

  const isCurrentlySleeping =
    dateISO === todayISO && isSleepMinute(nowMinutes);

  // Build contiguous intervals across 0..1440
  const cutPoints = new Set<number>([0, 1440, nowMinutes, sleepMin, wakeMin]);
  const sortedCuts = Array.from(cutPoints)
    .filter((pt) => pt >= 0 && pt <= 1440)
    .sort((a, b) => a - b);

  const rawIntervals: TimelineInterval[] = [];
  for (let i = 0; i < sortedCuts.length - 1; i++) {
    const startMin = sortedCuts[i];
    const endMin = sortedCuts[i + 1];
    if (endMin <= startMin) continue;
    const mid = (startMin + endMin) / 2;

    let type: TimelineInterval['type'] = 'waking';
    if (isSleepMinute(mid)) {
      type = 'sleep';
    } else if (mid < nowMinutes) {
      type = 'passed';
    } else {
      type = 'waking';
    }

    const prev = rawIntervals[rawIntervals.length - 1];
    if (prev && prev.type === type) {
      prev.endMin = endMin;
    } else {
      rawIntervals.push({ startMin, endMin, type });
    }
  }

  const slotMarkers: TimelineSlotMarker[] = [...slots]
    .sort((a, b) => a.order - b.order)
    .map((s) => {
      const m = hhmmToMinutes(s.time, 7 * 60);
      return {
        id: s.id,
        nameAr: s.nameAr,
        nameDe: s.nameDe,
        time: s.time,
        minutes: m,
        percent: Math.max(2, Math.min(98, Math.round((m / 1440) * 100))),
        isPassed: m <= nowMinutes,
      };
    });

  return {
    sleepHHMM,
    wakeHHMM,
    nowMinutes,
    percentPassed,
    minutesLeft,
    hoursLeftPart,
    minsLeftPart,
    isCurrentlySleeping,
    intervals: rawIntervals,
    slotMarkers,
  };
}

/**
 * Compresses a captured or selected image to target quality (default medium ~ 1600px long side),
 * applies optional horizontal mirroring for front camera, and detects if the photo is very dark.
 */
export function compressCapturedPhotoDataUrl(
  sourceDataUrl: string,
  qualityTier: 'low' | 'medium' | 'high' = 'medium',
  mirrorHorizontal = false
): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  isVeryDark: boolean;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxLongSide =
          qualityTier === 'low'
            ? 1024
            : qualityTier === 'high'
            ? 2048
            : 1600;
        const jpegQuality =
          qualityTier === 'low'
            ? 0.65
            : qualityTier === 'high'
            ? 0.88
            : 0.78;

        let targetW = img.width || 1200;
        let targetH = img.height || 1600;
        const longSide = Math.max(targetW, targetH);

        if (longSide > maxLongSide) {
          const scale = maxLongSide / longSide;
          targetW = Math.max(1, Math.round(targetW * scale));
          targetH = Math.max(1, Math.round(targetH * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

        if (mirrorHorizontal) {
          ctx.translate(targetW, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Sample luminance on a small grid to detect very dark photos
        let isVeryDark = false;
        try {
          const sampleData = ctx.getImageData(
            0,
            0,
            Math.min(64, targetW),
            Math.min(64, targetH)
          ).data;
          let sumLum = 0;
          let count = 0;
          for (let i = 0; i < sampleData.length; i += 16) {
            const r = sampleData[i];
            const g = sampleData[i + 1];
            const b = sampleData[i + 2];
            sumLum += 0.299 * r + 0.587 * g + 0.114 * b;
            count++;
          }
          const avgLum = count > 0 ? sumLum / count : 128;
          isVeryDark = avgLum < 26;
        } catch {
          isVeryDark = false;
        }

        const dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
        const base64Len = dataUrl.split(',')[1]?.length || 0;
        const sizeBytes = Math.round((base64Len * 3) / 4);

        resolve({
          dataUrl,
          width: targetW,
          height: targetH,
          sizeBytes,
          isVeryDark,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load image for compression'));
    img.src = sourceDataUrl;
  });
}

/**
 * Plays a soft, non-intrusive camera shutter click using Web Audio API.
 */
export function playSoftShutterSound(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(900, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.045);

    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 120);
  } catch {
    // ignore audio errors
  }
}

/**
 * Generates a real playable WAV audio dataUrl when recording in environments where
 * microphone hardware or permission is unavailable, so voice note playback & scrubbing always work.
 */
export function createSimulatedVoiceNoteWavDataUrl(durationMs: number): string {
  const sampleRate = 8000;
  const seconds = Math.max(1, Math.min(15, Math.round(durationMs / 1000)));
  const numSamples = sampleRate * seconds;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envelope = Math.sin(Math.PI * ((t % 1) / 1));
    const freq = 330 + 110 * Math.sin(t * 2.5);
    const sample = Math.sin(2 * Math.PI * freq * t) * envelope * 0.25;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:audio/wav;base64,${window.btoa(binary)}`;
}
