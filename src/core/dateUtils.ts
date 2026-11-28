import { FirstDayOfWeek, Language, NumberStyle, TimeFormatStyle } from '../data/models';

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function formatDigits(
  value: number | string,
  lang: Language,
  style: NumberStyle = 'auto'
): string {
  const str = String(value);
  const useArabic = style === 'arabic' || (style === 'auto' && lang === 'ar');
  if (!useArabic) {
    return str.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
  }
  return str.replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function addDaysISO(iso: string, delta: number): string {
  const dt = parseISODate(iso);
  dt.setDate(dt.getDate() + delta);
  return toISODate(dt);
}

export function getMonthEdgesISO(iso: string): {
  startOfMonth: string;
  endOfMonth: string;
} {
  const dt = parseISODate(iso);
  const y = dt.getFullYear();
  const m = dt.getMonth();
  const first = new Date(y, m, 1, 12, 0, 0);
  const last = new Date(y, m + 1, 0, 12, 0, 0);
  return {
    startOfMonth: toISODate(first),
    endOfMonth: toISODate(last),
  };
}

export function compareISODates(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function formatTimeDisplay(
  date: Date,
  lang: Language,
  timeFormat: TimeFormatStyle = 'auto',
  numberStyle: NumberStyle = 'auto'
): string {
  const use12h =
    timeFormat === '12h' || (timeFormat === 'auto' && lang === 'ar');

  let hours = date.getHours();
  const minutes = date.getMinutes();
  const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;

  if (use12h) {
    const isPM = hours >= 12;
    hours = hours % 12;
    if (hours === 0) hours = 12;
    const suffix = lang === 'ar' ? (isPM ? 'م' : 'ص') : isPM ? 'PM' : 'AM';
    const formatted = formatDigits(`${hours}:${minStr}`, lang, numberStyle);
    return `${formatted} ${suffix}`;
  }

  const hrStr = hours < 10 ? `0${hours}` : `${hours}`;
  return formatDigits(`${hrStr}:${minStr}`, lang, numberStyle);
}

export function formatHHMMDisplay(
  hhmm: string,
  lang: Language,
  timeFormat: TimeFormatStyle = 'auto',
  numberStyle: NumberStyle = 'auto'
): string {
  const [hStr, mStr] = (hhmm || '07:00').split(':');
  const dt = new Date();
  dt.setHours(Number(hStr) || 0, Number(mStr) || 0, 0, 0);
  return formatTimeDisplay(dt, lang, timeFormat, numberStyle);
}

export function formatTodayHeaderDate(
  date: Date,
  lang: Language,
  numberStyle: NumberStyle = 'auto'
): { weekday: string; dateText: string; isFriday: boolean } {
  const dayOfWeek = date.getDay(); // 0 = Sun, 5 = Fri, 6 = Sat
  const isFriday = dayOfWeek === 5;

  const weekdaysAr = [
    'الأحد',
    'الإثنين',
    'الثلاثاء',
    'الأربعاء',
    'الخميس',
    'الجمعة',
    'السبت',
  ];
  const weekdaysDe = [
    'Sonntag',
    'Montag',
    'Dienstag',
    'Mittwoch',
    'Donnerstag',
    'Freitag',
    'Samstag',
  ];

  const monthsAr = [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر',
  ];
  const monthsDe = [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ];

  const weekday = lang === 'ar' ? weekdaysAr[dayOfWeek] : weekdaysDe[dayOfWeek];
  const dayNum = formatDigits(date.getDate(), lang, numberStyle);
  const monthName =
    lang === 'ar' ? monthsAr[date.getMonth()] : monthsDe[date.getMonth()];
  const yearNum = formatDigits(date.getFullYear(), lang, numberStyle);

  const dateText =
    lang === 'ar'
      ? `${dayNum} ${monthName} ${yearNum}`
      : `${dayNum}. ${monthName} ${yearNum}`;

  return { weekday, dateText, isFriday };
}

export function getDayProgressPercent(date: Date): number {
  const totalMinutes = date.getHours() * 60 + date.getMinutes();
  const percent = Math.round((totalMinutes / 1440) * 100);
  return Math.max(0, Math.min(100, percent));
}

export function getOrderedWeekdays(
  firstDay: FirstDayOfWeek,
  lang: Language
): { index: number; short: string; full: string; isFriday: boolean }[] {
  const base = [
    { index: 0, arShort: 'أحد', arFull: 'الأحد', deShort: 'So', deFull: 'Sonntag' },
    { index: 1, arShort: 'إثن', arFull: 'الإثنين', deShort: 'Mo', deFull: 'Montag' },
    { index: 2, arShort: 'ثلا', arFull: 'الثلاثاء', deShort: 'Di', deFull: 'Dienstag' },
    { index: 3, arShort: 'أرب', arFull: 'الأربعاء', deShort: 'Mi', deFull: 'Mittwoch' },
    { index: 4, arShort: 'خمي', arFull: 'الخميس', deShort: 'Do', deFull: 'Donnerstag' },
    { index: 5, arShort: 'جمع', arFull: 'الجمعة', deShort: 'Fr', deFull: 'Freitag' },
    { index: 6, arShort: 'سبت', arFull: 'السبت', deShort: 'Sa', deFull: 'Samstag' },
  ];

  const startIdx =
    firstDay === 'saturday' ? 6 : firstDay === 'sunday' ? 0 : 1;

  const result = [];
  for (let i = 0; i < 7; i++) {
    const item = base[(startIdx + i) % 7];
    result.push({
      index: item.index,
      short: lang === 'ar' ? item.arShort : item.deShort,
      full: lang === 'ar' ? item.arFull : item.deFull,
      isFriday: item.index === 5,
    });
  }
  return result;
}

export function getWeekDatesForISO(
  selectedISO: string,
  firstDay: FirstDayOfWeek,
  lang: Language
): {
  iso: string;
  dayNumber: number;
  shortName: string;
  isFriday: boolean;
  isToday: boolean;
  isFuture: boolean;
  isPast: boolean;
}[] {
  const todayISO = toISODate(new Date());
  const targetDate = parseISODate(selectedISO);
  const dayOfWeek = targetDate.getDay(); // 0..6
  const startIdx =
    firstDay === 'saturday' ? 6 : firstDay === 'sunday' ? 0 : 1;

  const diffToStart = (dayOfWeek - startIdx + 7) % 7;
  const weekStart = new Date(targetDate);
  weekStart.setDate(targetDate.getDate() - diffToStart);

  const orderedMeta = getOrderedWeekdays(firstDay, lang);
  const days = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const iso = toISODate(d);
    days.push({
      iso,
      dayNumber: d.getDate(),
      shortName: orderedMeta[i].short,
      isFriday: d.getDay() === 5,
      isToday: iso === todayISO,
      isFuture: iso > todayISO,
      isPast: iso < todayISO,
    });
  }

  return days;
}
