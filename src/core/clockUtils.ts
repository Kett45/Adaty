import {
  Language,
  NumberStyle,
  TimeFormatStyle,
} from '../data/models';
import { formatDigits } from './dateUtils';

// =========================================================
// 1. BUILT-IN SYSTEM SOUNDS & CUSTOM AUDIO PLAYER
// =========================================================

export interface BuiltInSoundOption {
  id: string;
  nameAr: string;
  nameDe: string;
  notes: number[];
  waveType: OscillatorType;
  tempoMs: number;
}

export const BUILT_IN_SOUNDS: BuiltInSoundOption[] = [
  {
    id: 'gentle_chime',
    nameAr: 'رنين الفجر الهادئ',
    nameDe: 'Sanftes Morgenglockenspiel',
    notes: [523.25, 659.25, 783.99, 1046.5],
    waveType: 'sine',
    tempoMs: 140,
  },
  {
    id: 'crystal_harp',
    nameAr: 'نسيم الكريستال',
    nameDe: 'Kristall-Harfe',
    notes: [587.33, 739.99, 880.0, 1174.66],
    waveType: 'triangle',
    tempoMs: 160,
  },
  {
    id: 'energize_pulse',
    nameAr: 'نبض النشاط',
    nameDe: 'Energie-Impuls',
    notes: [440.0, 554.37, 659.25, 880.0, 659.25, 880.0],
    waveType: 'sine',
    tempoMs: 110,
  },
  {
    id: 'classic_bell',
    nameAr: 'جرس كلاسيكي واضح',
    nameDe: 'Klassischer Weckton',
    notes: [880.0, 987.77, 880.0, 987.77],
    waveType: 'square',
    tempoMs: 120,
  },
  {
    id: 'calm_oasis',
    nameAr: 'واحة السكينة',
    nameDe: 'Ruhige Oase',
    notes: [392.0, 493.88, 587.33, 783.99],
    waveType: 'sine',
    tempoMs: 200,
  },
];

export function getSoundDisplayName(
  soundType: 'system' | 'file' | 'recording',
  soundUri: string,
  lang: Language
): string {
  if (soundType === 'recording') {
    return lang === 'ar' ? 'تسجيل صوتي خاص 🎙️' : 'Eigene Sprachaufnahme 🎙️';
  }
  if (soundType === 'file') {
    const labelPart = soundUri.startsWith('name:')
      ? soundUri.split('|')[0].replace('name:', '')
      : '';
    if (labelPart) return `🎵 ${labelPart}`;
    return lang === 'ar' ? 'ملف صوتي من الموبايل 🎵' : 'Handy-Audiodatei 🎵';
  }
  const found =
    BUILT_IN_SOUNDS.find((s) => s.id === soundUri) || BUILT_IN_SOUNDS[0];
  return lang === 'ar' ? found.nameAr : found.nameDe;
}

export function extractDataUrlFromSoundUri(soundUri: string): string {
  if (!soundUri) return '';
  if (soundUri.startsWith('name:')) {
    const idx = soundUri.indexOf('|');
    return idx >= 0 ? soundUri.slice(idx + 1) : '';
  }
  if (soundUri.startsWith('data:')) {
    return soundUri;
  }
  return '';
}

/**
 * Plays a single preview burst of either a built-in sound or a custom audio dataUrl.
 * Returns `{ usedFallback: boolean, stop: () => void }`.
 */
export async function playSoundPreview(
  soundType: 'system' | 'file' | 'recording',
  soundUri: string,
  volume = 85
): Promise<{ usedFallback: boolean; stop: () => void }> {
  const gainLevel = Math.max(0.1, Math.min(1, volume / 100));

  if (soundType === 'file' || soundType === 'recording') {
    const dataUrl = extractDataUrlFromSoundUri(soundUri);
    if (dataUrl && dataUrl.startsWith('data:audio')) {
      try {
        const audio = new Audio(dataUrl);
        audio.volume = gainLevel;
        await audio.play();
        return {
          usedFallback: false,
          stop: () => {
            try {
              audio.pause();
              audio.currentTime = 0;
            } catch {
              // ignore
            }
          },
        };
      } catch {
        // Fallback to built-in chime below
      }
    }
    const fallback = playBuiltInMelodicBurst('gentle_chime', gainLevel);
    return { usedFallback: true, stop: fallback.stop };
  }

  const res = playBuiltInMelodicBurst(soundUri, gainLevel);
  return { usedFallback: false, stop: res.stop };
}

export function playBuiltInMelodicBurst(
  soundId: string,
  gainLevel = 0.8
): { stop: () => void } {
  const preset =
    BUILT_IN_SOUNDS.find((s) => s.id === soundId) || BUILT_IN_SOUNDS[0];
  let ctx: AudioContext | null = null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      ctx = new AudioCtx();
      const now = ctx.currentTime;
      preset.notes.forEach((freq, idx) => {
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = preset.waveType;
        const stepSec = (preset.tempoMs || 140) / 1000;
        osc.frequency.setValueAtTime(freq, now + idx * stepSec);

        const maxG =
          preset.waveType === 'square' ? gainLevel * 0.35 : gainLevel;
        gain.gain.setValueAtTime(0.001, now + idx * stepSec);
        gain.gain.exponentialRampToValueAtTime(
          maxG,
          now + idx * stepSec + 0.03
        );
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          now + idx * stepSec + 0.32
        );

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * stepSec);
        osc.stop(now + idx * stepSec + 0.35);
      });
    }
  } catch {
    // ignore
  }

  return {
    stop: () => {
      if (ctx) {
        try {
          ctx.close();
        } catch {
          // ignore
        }
        ctx = null;
      }
    },
  };
}

// =========================================================
// 2. BUILT-IN ALARM BACKGROUNDS & IMAGE CROP HELPER
// =========================================================

export interface BuiltInBackgroundOption {
  id: string;
  nameAr: string;
  nameDe: string;
  gradientCss: string;
  accentHex: string;
}

export const BUILT_IN_BACKGROUNDS: BuiltInBackgroundOption[] = [
  {
    id: 'bg:golden_dawn',
    nameAr: 'شروق ذهبي دافئ',
    nameDe: 'Goldene Morgendämmerung',
    gradientCss:
      'linear-gradient(160deg, #0f172a 0%, #1e1b4b 45%, #78350f 100%)',
    accentHex: '#f59e0b',
  },
  {
    id: 'bg:emerald_forest',
    nameAr: 'غابة الزمرد الهادئة',
    nameDe: 'Smaragd-Waldruhe',
    gradientCss:
      'linear-gradient(160deg, #022c22 0%, #064e3b 50%, #0f172a 100%)',
    accentHex: '#10b981',
  },
  {
    id: 'bg:midnight_aurora',
    nameAr: 'شفق منتصف الليل',
    nameDe: 'Mitternachts-Aurora',
    gradientCss:
      'linear-gradient(160deg, #090d16 0%, #1e1b4b 50%, #3b0764 100%)',
    accentHex: '#a855f7',
  },
  {
    id: 'bg:ocean_breeze',
    nameAr: 'نسيم المحيط الأزرق',
    nameDe: 'Ozean-Brise',
    gradientCss:
      'linear-gradient(160deg, #082f49 0%, #0369a1 50%, #0f172a 100%)',
    accentHex: '#38bdf8',
  },
  {
    id: 'bg:rose_horizon',
    nameAr: 'أفق الغروب الوردي',
    nameDe: 'Rosa Horizont',
    gradientCss:
      'linear-gradient(160deg, #1f122b 0%, #831843 50%, #4c0519 100%)',
    accentHex: '#f43f5e',
  },
];

export function resolveBackgroundStyle(backgroundImageUri?: string): {
  isCustomImage: boolean;
  imageUrl?: string;
  gradientCss: string;
} {
  if (!backgroundImageUri) {
    return {
      isCustomImage: false,
      gradientCss: BUILT_IN_BACKGROUNDS[0].gradientCss,
    };
  }
  if (backgroundImageUri.startsWith('data:image')) {
    return {
      isCustomImage: true,
      imageUrl: backgroundImageUri,
      gradientCss: BUILT_IN_BACKGROUNDS[0].gradientCss,
    };
  }
  const preset =
    BUILT_IN_BACKGROUNDS.find((b) => b.id === backgroundImageUri) ||
    BUILT_IN_BACKGROUNDS[0];
  return {
    isCustomImage: false,
    gradientCss: preset.gradientCss,
  };
}

/**
 * Crops and compresses a chosen gallery image to portrait phone aspect ratio (720×1280)
 * with zoom (1..2.5) and vertical/horizontal offset (-1..1).
 */
export function cropImageToPortraitDataUrl(
  sourceDataUrl: string,
  zoom = 1,
  offsetX = 0,
  offsetY = 0
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const targetW = 540;
        const targetH = 960;
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(sourceDataUrl);
          return;
        }

        const scaleBase = Math.max(targetW / img.width, targetH / img.height);
        const scale = scaleBase * Math.max(1, Math.min(2.5, zoom));
        const drawW = img.width * scale;
        const drawH = img.height * scale;

        const maxShiftX = Math.max(0, (drawW - targetW) / 2);
        const maxShiftY = Math.max(0, (drawH - targetH) / 2);

        const dx = (targetW - drawW) / 2 + offsetX * maxShiftX;
        const dy = (targetH - drawH) / 2 + offsetY * maxShiftY;

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, dx, dy, drawW, drawH);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        resolve(sourceDataUrl);
      }
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}

// =========================================================
// 3. TIMER & STOPWATCH FORMATTING
// =========================================================

export function formatDurationHHMMSS(
  ms: number,
  lang: Language,
  numberStyle: NumberStyle = 'auto'
): { hours: string; minutes: string; seconds: string; full: string } {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;

  const hStr = formatDigits(String(h).padStart(2, '0'), lang, numberStyle);
  const mStr = formatDigits(String(m).padStart(2, '0'), lang, numberStyle);
  const sStr = formatDigits(String(s).padStart(2, '0'), lang, numberStyle);

  return {
    hours: hStr,
    minutes: mStr,
    seconds: sStr,
    full: `${hStr}:${mStr}:${sStr}`,
  };
}

export function formatStopwatchTime(
  ms: number,
  lang: Language,
  numberStyle: NumberStyle = 'auto'
): { main: string; hundredths: string; full: string } {
  const safeMs = Math.max(0, ms);
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const hundredths = Math.floor((safeMs % 1000) / 10);

  const mPart = String(minutes).padStart(2, '0');
  const sPart = String(seconds).padStart(2, '0');
  const hPart = hours > 0 ? `${String(hours).padStart(2, '0')}:` : '';

  const mainRaw = `${hPart}${mPart}:${sPart}`;
  const hundRaw = String(hundredths).padStart(2, '0');

  const main = formatDigits(mainRaw, lang, numberStyle);
  const hund = formatDigits(hundRaw, lang, numberStyle);

  return {
    main,
    hundredths: hund,
    full: `${main}.${hund}`,
  };
}

// =========================================================
// 4. OFFLINE WORLD CLOCK CITIES CATALOG & TIMEZONE MATH
// =========================================================

export interface WorldCityCatalogItem {
  id: string;
  nameAr: string;
  nameDe: string;
  countryAr: string;
  countryDe: string;
  timeZoneId: string;
}

export const OFFLINE_WORLD_CITIES: WorldCityCatalogItem[] = [
  { id: 'city_cairo', nameAr: 'القاهرة', nameDe: 'Kairo', countryAr: 'مصر', countryDe: 'Ägypten', timeZoneId: 'Africa/Cairo' },
  { id: 'city_mecca', nameAr: 'مكة المكرمة', nameDe: 'Mekka', countryAr: 'السعودية', countryDe: 'Saudi-Arabien', timeZoneId: 'Asia/Riyadh' },
  { id: 'city_medina', nameAr: 'المدينة المنورة', nameDe: 'Medina', countryAr: 'السعودية', countryDe: 'Saudi-Arabien', timeZoneId: 'Asia/Riyadh' },
  { id: 'city_riyadh', nameAr: 'الرياض', nameDe: 'Riad', countryAr: 'السعودية', countryDe: 'Saudi-Arabien', timeZoneId: 'Asia/Riyadh' },
  { id: 'city_berlin', nameAr: 'برلين', nameDe: 'Berlin', countryAr: 'ألمانيا', countryDe: 'Deutschland', timeZoneId: 'Europe/Berlin' },
  { id: 'city_munich', nameAr: 'ميونخ', nameDe: 'München', countryAr: 'ألمانيا', countryDe: 'Deutschland', timeZoneId: 'Europe/Berlin' },
  { id: 'city_frankfurt', nameAr: 'فرانكفورت', nameDe: 'Frankfurt', countryAr: 'ألمانيا', countryDe: 'Deutschland', timeZoneId: 'Europe/Berlin' },
  { id: 'city_vienna', nameAr: 'فيينا', nameDe: 'Wien', countryAr: 'النمسا', countryDe: 'Österreich', timeZoneId: 'Europe/Vienna' },
  { id: 'city_zurich', nameAr: 'زيورخ', nameDe: 'Zürich', countryAr: 'سويسرا', countryDe: 'Schweiz', timeZoneId: 'Europe/Zurich' },
  { id: 'city_dubai', nameAr: 'دبي', nameDe: 'Dubai', countryAr: 'الإمارات', countryDe: 'VAE', timeZoneId: 'Asia/Dubai' },
  { id: 'city_doha', nameAr: 'الدوحة', nameDe: 'Doha', countryAr: 'قطر', countryDe: 'Katar', timeZoneId: 'Asia/Qatar' },
  { id: 'city_kuwait', nameAr: 'الكويت', nameDe: 'Kuwait-Stadt', countryAr: 'الكويت', countryDe: 'Kuwait', timeZoneId: 'Asia/Kuwait' },
  { id: 'city_amman', nameAr: 'عمّان', nameDe: 'Amman', countryAr: 'الأردن', countryDe: 'Jordanien', timeZoneId: 'Asia/Amman' },
  { id: 'city_jerusalem', nameAr: 'القدس', nameDe: 'Jerusalem', countryAr: 'فلسطين', countryDe: 'Palästina', timeZoneId: 'Asia/Jerusalem' },
  { id: 'city_casablanca', nameAr: 'الدار البيضاء', nameDe: 'Casablanca', countryAr: 'المغرب', countryDe: 'Marokko', timeZoneId: 'Africa/Casablanca' },
  { id: 'city_algiers', nameAr: 'الجزائر', nameDe: 'Algier', countryAr: 'الجزائر', countryDe: 'Algerien', timeZoneId: 'Africa/Algiers' },
  { id: 'city_tunis', nameAr: 'تونس', nameDe: 'Tunis', countryAr: 'تونس', countryDe: 'Tunesien', timeZoneId: 'Africa/Tunis' },
  { id: 'city_istanbul', nameAr: 'إسطنبول', nameDe: 'Istanbul', countryAr: 'تركيا', countryDe: 'Türkei', timeZoneId: 'Europe/Istanbul' },
  { id: 'city_london', nameAr: 'لندن', nameDe: 'London', countryAr: 'بريطانيا', countryDe: 'Großbritannien', timeZoneId: 'Europe/London' },
  { id: 'city_paris', nameAr: 'باريس', nameDe: 'Paris', countryAr: 'فرنسا', countryDe: 'Frankreich', timeZoneId: 'Europe/Paris' },
  { id: 'city_madrid', nameAr: 'مدريد', nameDe: 'Madrid', countryAr: 'إسبانيا', countryDe: 'Spanien', timeZoneId: 'Europe/Madrid' },
  { id: 'city_rome', nameAr: 'روما', nameDe: 'Rom', countryAr: 'إيطاليا', countryDe: 'Italien', timeZoneId: 'Europe/Rome' },
  { id: 'city_new_york', nameAr: 'نيويورك', nameDe: 'New York', countryAr: 'أمريكا', countryDe: 'USA', timeZoneId: 'America/New_York' },
  { id: 'city_chicago', nameAr: 'شيكاغو', nameDe: 'Chicago', countryAr: 'أمريكا', countryDe: 'USA', timeZoneId: 'America/Chicago' },
  { id: 'city_los_angeles', nameAr: 'لوس أنجلوس', nameDe: 'Los Angeles', countryAr: 'أمريكا', countryDe: 'USA', timeZoneId: 'America/Los_Angeles' },
  { id: 'city_toronto', nameAr: 'تورونتو', nameDe: 'Toronto', countryAr: 'كندا', countryDe: 'Kanada', timeZoneId: 'America/Toronto' },
  { id: 'city_sao_paulo', nameAr: 'ساو باولو', nameDe: 'São Paulo', countryAr: 'البرازيل', countryDe: 'Brasilien', timeZoneId: 'America/Sao_Paulo' },
  { id: 'city_new_delhi', nameAr: 'نيودلهي (توقيت نصفي)', nameDe: 'Neu-Delhi (+5:30)', countryAr: 'الهند', countryDe: 'Indien', timeZoneId: 'Asia/Kolkata' },
  { id: 'city_tehran', nameAr: 'طهران (توقيت نصفي)', nameDe: 'Teheran (+3:30)', countryAr: 'إيران', countryDe: 'Iran', timeZoneId: 'Asia/Tehran' },
  { id: 'city_kathmandu', nameAr: 'كاتماندو (+5:45)', nameDe: 'Kathmandu (+5:45)', countryAr: 'نيبال', countryDe: 'Nepal', timeZoneId: 'Asia/Kathmandu' },
  { id: 'city_tokyo', nameAr: 'طوكيو', nameDe: 'Tokio', countryAr: 'اليابان', countryDe: 'Japan', timeZoneId: 'Asia/Tokyo' },
  { id: 'city_seoul', nameAr: 'سيول', nameDe: 'Seoul', countryAr: 'كوريا الجنوبية', countryDe: 'Südkorea', timeZoneId: 'Asia/Seoul' },
  { id: 'city_beijing', nameAr: 'بكين', nameDe: 'Peking', countryAr: 'الصين', countryDe: 'China', timeZoneId: 'Asia/Shanghai' },
  { id: 'city_singapore', nameAr: 'سنغافورة', nameDe: 'Singapur', countryAr: 'سنغافورة', countryDe: 'Singapur', timeZoneId: 'Asia/Singapore' },
  { id: 'city_sydney', nameAr: 'سيدني', nameDe: 'Sydney', countryAr: 'أستراليا', countryDe: 'Australien', timeZoneId: 'Australia/Sydney' },
];

export interface CityTimeComputed {
  formattedTime: string;
  hour24: number;
  minute: number;
  second: number;
  isDaytime: boolean; // 06:00 .. 17:59
  dayDiffLabel: string; // Today / Tomorrow / Yesterday
  utcOffsetLabel: string; // e.g. UTC+2 or UTC+5:30
  diffFromLocalLabel: string; // e.g. +1 hr / -3.5 hrs / Same time
}

export function computeCityTimeInfo(
  timeZoneId: string,
  now: Date,
  lang: Language,
  timeFormat: TimeFormatStyle = 'auto',
  numberStyle: NumberStyle = 'auto'
): CityTimeComputed {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZoneId,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const getVal = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value || 0);

    const cYear = getVal('year');
    const cMonth = getVal('month');
    const cDay = getVal('day');
    const rawHour = getVal('hour');
    const hour24 = rawHour === 24 ? 0 : rawHour;
    const minute = getVal('minute');
    const second = getVal('second');

    // Calculate offset in minutes compared to UTC and compared to local device time
    const cityAsUTC = Date.UTC(cYear, cMonth - 1, cDay, hour24, minute, 0);
    const nowRoundedUTC =
      Math.floor(now.getTime() / 60000) * 60000;
    const utcOffsetMinutes = Math.round(
      (cityAsUTC - nowRoundedUTC) / 60000
    );

    const localAsUTC = Date.UTC(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      now.getHours(),
      now.getMinutes(),
      0
    );
    const localOffsetMinutes = Math.round(
      (localAsUTC - nowRoundedUTC) / 60000
    );
    const diffFromLocalMins = utcOffsetMinutes - localOffsetMinutes;

    // Day difference: compare YYYY-MM-DD
    const cityDateNum = cYear * 10000 + cMonth * 100 + cDay;
    const localDateNum =
      now.getFullYear() * 10000 +
      (now.getMonth() + 1) * 100 +
      now.getDate();

    let dayDiffLabel = lang === 'ar' ? 'اليوم' : 'Heute';
    if (cityDateNum > localDateNum) {
      dayDiffLabel = lang === 'ar' ? 'غداً' : 'Morgen';
    } else if (cityDateNum < localDateNum) {
      dayDiffLabel = lang === 'ar' ? 'أمس' : 'Gestern';
    }

    // Format UTC offset (handles half-hour & 45-min offsets like +5:30 or +5:45)
    const sign = utcOffsetMinutes >= 0 ? '+' : '-';
    const absUtcMins = Math.abs(utcOffsetMinutes);
    const uH = Math.floor(absUtcMins / 60);
    const uM = absUtcMins % 60;
    const utcRaw =
      uM > 0
        ? `UTC${sign}${uH}:${String(uM).padStart(2, '0')}`
        : `UTC${sign}${uH}`;
    const utcOffsetLabel = formatDigits(utcRaw, lang, numberStyle);

    // Format difference from local phone time
    let diffFromLocalLabel =
      lang === 'ar' ? 'نفس توقيتك' : 'Gleiche Zeit';
    if (diffFromLocalMins !== 0) {
      const dSign = diffFromLocalMins > 0 ? '+' : '-';
      const absDiff = Math.abs(diffFromLocalMins);
      const dH = Math.floor(absDiff / 60);
      const dM = absDiff % 60;
      const numPart =
        dM > 0
          ? `${dSign}${dH}:${String(dM).padStart(2, '0')}`
          : `${dSign}${dH}`;
      const localizedNum = formatDigits(numPart, lang, numberStyle);
      diffFromLocalLabel =
        lang === 'ar'
          ? `${localizedNum} س`
          : `${localizedNum} Std.`;
    }

    // Format displayed time
    const use12h =
      timeFormat === '12h' || (timeFormat === 'auto' && lang === 'ar');
    const minStr = String(minute).padStart(2, '0');
    let formattedTime = '';

    if (use12h) {
      const isPM = hour24 >= 12;
      let h12 = hour24 % 12;
      if (h12 === 0) h12 = 12;
      const suffix = lang === 'ar' ? (isPM ? 'م' : 'ص') : isPM ? 'PM' : 'AM';
      formattedTime = `${formatDigits(
        `${h12}:${minStr}`,
        lang,
        numberStyle
      )} ${suffix}`;
    } else {
      const hrStr = String(hour24).padStart(2, '0');
      formattedTime = formatDigits(
        `${hrStr}:${minStr}`,
        lang,
        numberStyle
      );
    }

    const isDaytime = hour24 >= 6 && hour24 < 18;

    return {
      formattedTime,
      hour24,
      minute,
      second,
      isDaytime,
      dayDiffLabel,
      utcOffsetLabel,
      diffFromLocalLabel,
    };
  } catch {
    return {
      formattedTime: '--:--',
      hour24: 12,
      minute: 0,
      second: 0,
      isDaytime: true,
      dayDiffLabel: lang === 'ar' ? 'اليوم' : 'Heute',
      utcOffsetLabel: 'UTC',
      diffFromLocalLabel: '',
    };
  }
}
