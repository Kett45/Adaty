import {
  Alarm,
  AppSettings,
  Attachment,
  DayEntry,
  DayNote,
  Goal,
  GoalStep,
  Habit,
  Note,
  Photo,
  Slot,
  TimerItem,
  TimerPreset,
  VoiceNote,
} from '../../data/models';
import { addDaysISO, getWeekDatesForISO, toISODate } from '../../core/dateUtils';
import {
  calculateDayScore,
  isHabitEntryCompleted,
  isHabitScheduledForDate,
} from '../../core/habitUtils';
import {
  buildZipArchivesAsync,
  dataUrlToUint8Array,
  GeneratedZipPart,
  ZipFileEntryInput,
} from './zipBuilder';

export type ExportPeriodMode =
  | 'today'
  | 'chosenDay'
  | 'week'
  | 'month'
  | 'year'
  | 'customRange'
  | 'specificDays'
  | 'everything';

export interface ExportContentFlags {
  includeHabits: boolean;
  includeGoals: boolean;
  includeNotes: boolean;
  includeAlarmsTimers: boolean;
  includeStats: boolean;
  includeAudio: boolean;
  includePhotos: boolean;
  lightTextOnly: boolean;
}

export interface ExportConfig {
  mode: ExportPeriodMode;
  chosenDayISO: string;
  weekRefISO: string;
  monthKey: string; // YYYY-MM
  yearStr: string;  // YYYY
  rangeStartISO: string;
  rangeEndISO: string;
  specificDays: string[]; // YYYY-MM-DD[]
  flags: ExportContentFlags;
  splitPartSizeMB: number; // 0 = no split, 10, 25, 50
}

export interface ExportHistoryItem {
  id: string;
  periodLabelAr: string;
  periodLabelDe: string;
  createdAt: string;
  sizeBytes: number;
  partsCount: number;
  lightTextOnly: boolean;
  daysCount: number;
  config: ExportConfig;
  cachedReportMd: string;
}

const EXPORT_HISTORY_KEY = 'adaty_export_history_v1';

export function loadExportHistory(): ExportHistoryItem[] {
  try {
    const raw = localStorage.getItem(EXPORT_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveExportHistoryItem(item: ExportHistoryItem): void {
  try {
    const list = loadExportHistory().filter((x) => x.id !== item.id);
    const updated = [item, ...list].slice(0, 30);
    localStorage.setItem(EXPORT_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota error
  }
}

export function deleteExportHistoryItem(id: string): ExportHistoryItem[] {
  const updated = loadExportHistory().filter((x) => x.id !== id);
  try {
    localStorage.setItem(EXPORT_HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

/**
 * Resolves the sorted list of YYYY-MM-DD dates for the chosen ExportConfig.
 * Automatically swaps start/end if rangeStartISO > rangeEndISO.
 */
export function resolveExportDateList(
  config: ExportConfig,
  settings: AppSettings,
  allDatesFromData: string[]
): { dates: string[]; labelAr: string; labelDe: string } {
  const todayISO = toISODate(new Date());

  if (config.mode === 'today') {
    return {
      dates: [todayISO],
      labelAr: `اليوم (${todayISO})`,
      labelDe: `Heute (${todayISO})`,
    };
  }

  if (config.mode === 'chosenDay') {
    const d = config.chosenDayISO || todayISO;
    return {
      dates: [d],
      labelAr: `يوم (${d})`,
      labelDe: `Tag (${d})`,
    };
  }

  if (config.mode === 'week') {
    const wkDays = getWeekDatesForISO(
      config.weekRefISO || todayISO,
      settings.firstDayOfWeek,
      settings.language
    );
    const list = wkDays.map((w) => w.iso);
    return {
      dates: list,
      labelAr: `أسبوع (${list[0]} إلى ${list[list.length - 1]})`,
      labelDe: `Woche (${list[0]} bis ${list[list.length - 1]})`,
    };
  }

  if (config.mode === 'month') {
    const mk = config.monthKey || todayISO.slice(0, 7);
    const [y, m] = mk.split('-').map(Number);
    const count = new Date(y || 2026, m || 12, 0).getDate();
    const list: string[] = [];
    for (let d = 1; d <= count; d++) {
      list.push(`${mk}-${String(d).padStart(2, '0')}`);
    }
    return {
      dates: list,
      labelAr: `شهر (${mk})`,
      labelDe: `Monat (${mk})`,
    };
  }

  if (config.mode === 'year') {
    const yr = Number(config.yearStr) || Number(todayISO.slice(0, 4)) || 2026;
    const list: string[] = [];
    let cur = `${yr}-01-01`;
    const end = `${yr}-12-31`;
    while (cur <= end && list.length < 366) {
      list.push(cur);
      cur = addDaysISO(cur, 1);
    }
    return {
      dates: list,
      labelAr: `سنة كاملة (${yr})`,
      labelDe: `Ganzes Jahr (${yr})`,
    };
  }

  if (config.mode === 'specificDays') {
    const sorted = Array.from(new Set(config.specificDays)).sort();
    const list = sorted.length > 0 ? sorted : [todayISO];
    return {
      dates: list,
      labelAr: `أيام محددة (${list.length} يوم)`,
      labelDe: `Ausgewählte Tage (${list.length} Tage)`,
    };
  }

  if (config.mode === 'customRange') {
    let start = config.rangeStartISO || todayISO;
    let end = config.rangeEndISO || todayISO;
    if (start > end) {
      const tmp = start;
      start = end;
      end = tmp;
    }
    const list: string[] = [];
    let cur = start;
    while (cur <= end && list.length < 735) {
      list.push(cur);
      cur = addDaysISO(cur, 1);
    }
    return {
      dates: list,
      labelAr: `فترة (${start} إلى ${end})`,
      labelDe: `Zeitraum (${start} bis ${end})`,
    };
  }

  // 'everything'
  const uniqueDates = Array.from(
    new Set([todayISO, ...allDatesFromData])
  ).sort();
  if (uniqueDates.length <= 1) {
    return {
      dates: [todayISO],
      labelAr: `كل البيانات (${todayISO})`,
      labelDe: `Alle Daten (${todayISO})`,
    };
  }
  const minDate = uniqueDates[0];
  const maxDate = uniqueDates[uniqueDates.length - 1];
  const fullRange: string[] = [];
  let cur = minDate;
  while (cur <= maxDate && fullRange.length < 735) {
    fullRange.push(cur);
    cur = addDaysISO(cur, 1);
  }
  return {
    dates: fullRange,
    labelAr: `كل البيانات (${minDate} إلى ${maxDate})`,
    labelDe: `Alle Daten (${minDate} bis ${maxDate})`,
  };
}

function sanitizeFileSlug(input: string, fallback: string): string {
  const cleaned = input
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 40);
  return cleaned || fallback;
}

function extractTimeTagFromISO(isoTimestamp: string, idx: number): string {
  try {
    const dt = new Date(isoTimestamp);
    if (!isNaN(dt.getTime())) {
      const h = String(dt.getHours()).padStart(2, '0');
      const m = String(dt.getMinutes()).padStart(2, '0');
      const s = String(dt.getSeconds()).padStart(2, '0');
      return `${h}-${m}-${s}_${idx + 1}`;
    }
  } catch {
    // fallback
  }
  return `item_${idx + 1}`;
}

export function formatNoteToMarkdown(note: Note): string {
  const lines: string[] = [];
  lines.push(`# ${note.title || 'ملاحظة / Notiz'}`);
  lines.push(
    `Date: ${note.date || 'Free Note (No Date)'} | Color: ${note.color} | Pinned: ${
      note.pinned ? 'Yes' : 'No'
    }`
  );
  lines.push('');

  for (const b of note.blocks) {
    const indentPrefix = b.indent === 1 ? '  ' : '';
    let text = b.text || '';
    if (b.bold) text = `**${text}**`;
    if (b.italic) text = `*${text}*`;
    if (b.heading) text = `### ${text}`;

    if (b.type === 'checkbox') {
      lines.push(`${indentPrefix}- [${b.done ? 'x' : ' '}] ${text}`);
    } else if (b.type === 'bullet') {
      lines.push(`${indentPrefix}- ${text}`);
    } else {
      lines.push(`${indentPrefix}${text}`);
    }
  }
  return lines.join('\n');
}

export interface ExportDataPayload {
  settings: AppSettings;
  slots: Slot[];
  habits: Habit[];
  dayEntries: DayEntry[];
  dayNotes: DayNote[];
  goals: Goal[];
  goalSteps: GoalStep[];
  notes: Note[];
  voiceNotes: VoiceNote[];
  photos: Photo[];
  attachments: Attachment[];
  alarms: Alarm[];
  timers: TimerItem[];
  timerPresets: TimerPreset[];
}

export function estimateExportSizeBytes(
  config: ExportConfig,
  payload: ExportDataPayload
): { estimatedBytes: number; datesCount: number } {
  const allDates = [
    ...payload.dayEntries.map((e) => e.date),
    ...payload.dayNotes.map((n) => n.date),
    ...payload.voiceNotes.map((v) => v.date),
    ...payload.photos.map((p) => p.date),
    ...payload.attachments.map((a) => a.date),
  ];
  const { dates } = resolveExportDateList(config, payload.settings, allDates);
  const dateSet = new Set(dates);

  let bytes = 12 * 1024 + dates.length * 512; // Base README + report.md + data.json + entries.csv

  if (!config.flags.lightTextOnly) {
    if (config.flags.includeAudio) {
      for (const v of payload.voiceNotes) {
        if (dateSet.has(v.date)) {
          bytes += Math.round((v.dataUrl?.length || 0) * 0.75);
        }
      }
    }
    if (config.flags.includePhotos) {
      for (const p of payload.photos) {
        if (dateSet.has(p.date)) {
          bytes += p.sizeBytes || Math.round((p.dataUrl?.length || 0) * 0.75);
        }
      }
    }
    for (const a of payload.attachments) {
      if (dateSet.has(a.date)) {
        bytes += a.sizeBytes || Math.round((a.dataUrl?.length || 0) * 0.75);
      }
    }
  }

  return { estimatedBytes: bytes, datesCount: dates.length };
}

/**
 * Generates the complete bundle of files (README.txt, report.md, data.json, entries.csv,
 * days/YYYY-MM-DD/{notes,audio,photos,files}, and notes/) for the chosen period.
 */
export function prepareExportArchiveFiles(
  config: ExportConfig,
  payload: ExportDataPayload
): {
  files: ZipFileEntryInput[];
  reportMd: string;
  periodLabelAr: string;
  periodLabelDe: string;
  datesCount: number;
} {
  const allDates = [
    ...payload.dayEntries.map((e) => e.date),
    ...payload.dayNotes.map((n) => n.date),
    ...payload.voiceNotes.map((v) => v.date),
    ...payload.photos.map((p) => p.date),
    ...payload.attachments.map((a) => a.date),
  ];

  const { dates, labelAr, labelDe } = resolveExportDateList(
    config,
    payload.settings,
    allDates
  );
  const dateSet = new Set(dates);
  const files: ZipFileEntryInput[] = [];

  // 1. README.txt
  const readmeText = [
    '===================================================================',
    'عاداتي (Adaty) — حزمة تصدير البيانات الكاملة / Vollständiges Datenpaket',
    '===================================================================',
    `الفترة المصدرة / Zeitraum: ${labelAr} | ${labelDe}`,
    `تاريخ التصدير / Exportiert am: ${new Date().toISOString()}`,
    `الوضع / Modus: ${
      config.flags.lightTextOnly
        ? 'نسخة نصية خفيفة بدون صوت وصور (Text-Only Light Mode)'
        : 'نسخة كاملة مع الوسائط (Full Export with Media)'
    }`,
    '',
    'شرح الملفات والمجلدات بالداخل (Folder Structure):',
    '1. README.txt  : هذا الملف ويشرح محتويات الحزمة بكلمات بسيطة.',
    '2. report.md   : ملخص شامل مقروء للبشر ولنماذج الذكاء الاصطناعي (جداول الأيام، العادات، الملاحظات، الأهداف، الإحصائيات، وأسماء ملفات الصوت والصور).',
    '3. data.json   : كل البيانات المهيكلة للفترة بصيغة JSON مع مطابقة أسماء ملفات الوسائط.',
    '4. entries.csv : جدول كل تسجيلات العادات اليومية لفتحه في Excel أو Google Sheets.',
    '5. days/YYYY-MM-DD/ :',
    '   - notes/    : ملاحظات ذلك اليوم كملفات Markdown (.md) مقروءة.',
    '   - audio/    : التسجيلات الصوتية لذلك اليوم مرتبة بالوقت.',
    '   - photos/   : الصور الملتقطة لذلك اليوم مرتبة بالوقت.',
    '   - files/    : الملفات المشاركة من التطبيقات الأخرى لذلك اليوم.',
    '6. notes/      : الملاحظات الحرة غير المرتبطة بتاريخ محدد.',
    '===================================================================',
  ].join('\n');

  files.push({ path: 'README.txt', content: readmeText });

  // Index data by date
  const entriesByDate: Record<string, Record<string, DayEntry>> = {};
  for (const e of payload.dayEntries) {
    if (dateSet.has(e.date)) {
      if (!entriesByDate[e.date]) entriesByDate[e.date] = {};
      entriesByDate[e.date][e.habitId] = e;
    }
  }

  const dayNoteByDate = new Map<string, DayNote>();
  for (const dn of payload.dayNotes) {
    if (dateSet.has(dn.date)) dayNoteByDate.set(dn.date, dn);
  }

  const notesByDate: Record<string, Note[]> = {};
  const freeNotes: Note[] = [];
  for (const n of payload.notes) {
    if (n.date) {
      if (dateSet.has(n.date)) {
        if (!notesByDate[n.date]) notesByDate[n.date] = [];
        notesByDate[n.date].push(n);
      }
    } else {
      freeNotes.push(n);
    }
  }

  const voiceByDate: Record<string, VoiceNote[]> = {};
  for (const v of payload.voiceNotes) {
    if (dateSet.has(v.date)) {
      if (!voiceByDate[v.date]) voiceByDate[v.date] = [];
      voiceByDate[v.date].push(v);
    }
  }

  const photosByDate: Record<string, Photo[]> = {};
  for (const p of payload.photos) {
    if (dateSet.has(p.date)) {
      if (!photosByDate[p.date]) photosByDate[p.date] = [];
      photosByDate[p.date].push(p);
    }
  }

  const attachmentsByDate: Record<string, Attachment[]> = {};
  for (const a of payload.attachments) {
    if (dateSet.has(a.date)) {
      if (!attachmentsByDate[a.date]) attachmentsByDate[a.date] = [];
      attachmentsByDate[a.date].push(a);
    }
  }

  const csvRows: string[] = [
    '\uFEFFDate,HabitId,HabitName,SlotId,Type,Scheduled,Completed,NumberValue,TargetValue',
  ];

  const reportLines: string[] = [];
  reportLines.push(`# تقرير عاداتي (Adaty Report) — ${labelAr} / ${labelDe}`);
  reportLines.push('');
  reportLines.push(`- **عدد الأيام في الفترة (Days in range):** ${dates.length}`);
  reportLines.push(
    `- **نوع التصدير (Export Mode):** ${
      config.flags.lightTextOnly ? 'Light Text-Only' : 'Full with Media'
    }`
  );
  reportLines.push('');

  let totalScheduled = 0;
  let totalCompleted = 0;
  let perfectDays = 0;

  const structuredDaysJson: Record<string, unknown>[] = [];

  for (const dateISO of dates) {
    const dayMap = entriesByDate[dateISO] || {};
    const score = calculateDayScore(payload.habits, dayMap, dateISO);
    totalScheduled += score.scheduledCount;
    totalCompleted += score.completedCount;
    if (score.isPerfectDay) perfectDays++;

    const dayHabitRecords: Record<string, unknown>[] = [];
    if (config.flags.includeHabits) {
      for (const h of payload.habits) {
        const entry = dayMap[h.id];
        const scheduled = isHabitScheduledForDate(h, dateISO, entry);
        const completed = isHabitEntryCompleted(h, entry);
        if (scheduled || entry) {
          dayHabitRecords.push({
            habitId: h.id,
            name: h.name,
            type: h.type,
            scheduled,
            completed,
            numberValue: entry?.numberValue ?? null,
            targetValue: h.targetValue ?? null,
          });
          csvRows.push(
            [
              dateISO,
              `"${h.id}"`,
              `"${h.name.replace(/"/g, '""')}"`,
              `"${h.slotId}"`,
              h.type,
              scheduled ? 'Yes' : 'No',
              completed ? 'Yes' : 'No',
              entry?.numberValue ?? '',
              h.targetValue ?? '',
            ].join(',')
          );
        }
      }
    }

    // Per-day Notes folder: days/YYYY-MM-DD/notes/
    const dayNoteFiles: string[] = [];
    const quickDn = dayNoteByDate.get(dateISO);
    if (config.flags.includeNotes && quickDn && quickDn.text.trim()) {
      const qPath = `days/${dateISO}/notes/day_quick_note.md`;
      files.push({
        path: qPath,
        content: `# ملاحظة اليوم السريعة (${dateISO})\n\n${quickDn.text}\n`,
      });
      dayNoteFiles.push(qPath);
    }

    const dNotes = notesByDate[dateISO] || [];
    if (config.flags.includeNotes) {
      dNotes.forEach((n, idx) => {
        const slug = sanitizeFileSlug(n.title, `note_${idx + 1}`);
        const nPath = `days/${dateISO}/notes/${String(idx + 1).padStart(
          2,
          '0'
        )}_${slug}.md`;
        files.push({
          path: nPath,
          content: formatNoteToMarkdown(n),
        });
        dayNoteFiles.push(nPath);
      });
    }

    // Per-day Audio folder: days/YYYY-MM-DD/audio/
    const dayAudioFiles: {
      fileName: string;
      title: string;
      durationMs: number;
      status: string;
    }[] = [];
    const dVoices = voiceByDate[dateISO] || [];
    if (config.flags.includeAudio) {
      dVoices.forEach((vn, idx) => {
        const timeTag = extractTimeTagFromISO(vn.createdAt, idx);
        const decoded = dataUrlToUint8Array(vn.dataUrl);
        const fileName = `${timeTag}_voice.${decoded.ext || 'wav'}`;
        const fullPath = `days/${dateISO}/audio/${fileName}`;

        if (config.flags.lightTextOnly) {
          dayAudioFiles.push({
            fileName: fullPath,
            title: vn.title,
            durationMs: vn.durationMs,
            status: 'omitted_in_light_mode',
          });
        } else if (decoded.bytes) {
          files.push({ path: fullPath, content: decoded.bytes });
          dayAudioFiles.push({
            fileName: fullPath,
            title: vn.title,
            durationMs: vn.durationMs,
            status: 'included',
          });
        } else {
          dayAudioFiles.push({
            fileName: fullPath,
            title: vn.title,
            durationMs: vn.durationMs,
            status: 'missing_on_disk',
          });
        }
      });
    }

    // Per-day Photos folder: days/YYYY-MM-DD/photos/
    const dayPhotoFiles: {
      fileName: string;
      caption: string;
      sizeBytes: number;
      status: string;
    }[] = [];
    const dPhotos = photosByDate[dateISO] || [];
    if (config.flags.includePhotos) {
      dPhotos.forEach((ph, idx) => {
        const timeTag = extractTimeTagFromISO(ph.createdAt, idx);
        const decoded = dataUrlToUint8Array(ph.dataUrl);
        const fileName = `${timeTag}_photo.${decoded.ext || 'jpg'}`;
        const fullPath = `days/${dateISO}/photos/${fileName}`;

        if (config.flags.lightTextOnly) {
          dayPhotoFiles.push({
            fileName: fullPath,
            caption: ph.caption,
            sizeBytes: ph.sizeBytes,
            status: 'omitted_in_light_mode',
          });
        } else if (decoded.bytes) {
          files.push({ path: fullPath, content: decoded.bytes });
          dayPhotoFiles.push({
            fileName: fullPath,
            caption: ph.caption,
            sizeBytes: ph.sizeBytes,
            status: 'included',
          });
        } else {
          dayPhotoFiles.push({
            fileName: fullPath,
            caption: ph.caption,
            sizeBytes: ph.sizeBytes,
            status: 'missing_on_disk',
          });
        }
      });
    }

    // Per-day Shared Files folder: days/YYYY-MM-DD/files/
    const daySharedFiles: { fileName: string; status: string }[] = [];
    const dAtt = attachmentsByDate[dateISO] || [];
    dAtt.forEach((att, idx) => {
      const safeName = sanitizeFileSlug(att.name, `shared_${idx + 1}`);
      const fullPath = `days/${dateISO}/files/${String(idx + 1).padStart(
        2,
        '0'
      )}_${safeName}`;
      const decoded = dataUrlToUint8Array(att.dataUrl);
      if (!config.flags.lightTextOnly && decoded.bytes) {
        files.push({ path: fullPath, content: decoded.bytes });
        daySharedFiles.push({ fileName: fullPath, status: 'included' });
      } else {
        daySharedFiles.push({
          fileName: fullPath,
          status: config.flags.lightTextOnly
            ? 'omitted_in_light_mode'
            : 'missing_on_disk',
        });
      }
    });

    structuredDaysJson.push({
      date: dateISO,
      scorePercent: score.percent,
      completedCount: score.completedCount,
      scheduledCount: score.scheduledCount,
      quickNote: config.flags.includeNotes ? quickDn?.text || '' : undefined,
      habits: config.flags.includeHabits ? dayHabitRecords : undefined,
      noteFiles: dayNoteFiles,
      audioFiles: dayAudioFiles,
      photoFiles: dayPhotoFiles,
      sharedFiles: daySharedFiles,
    });
  }

  // Free notes without a date go in top-level notes/ folder
  const freeNoteFiles: string[] = [];
  if (config.flags.includeNotes) {
    freeNotes.forEach((fn, idx) => {
      const slug = sanitizeFileSlug(fn.title, `free_note_${idx + 1}`);
      const fnPath = `notes/${String(idx + 1).padStart(2, '0')}_${slug}.md`;
      files.push({
        path: fnPath,
        content: formatNoteToMarkdown(fn),
      });
      freeNoteFiles.push(fnPath);
    });
  }

  const overallPercent =
    totalScheduled > 0
      ? Math.round((totalCompleted / totalScheduled) * 100)
      : 0;

  if (config.flags.includeStats) {
    reportLines.push('## 1. الإحصائيات العامة للفترة (Overall Stats)');
    reportLines.push(
      `- **نسبة الإنجاز الكلية (Completion Rate):** ${overallPercent}% (${totalCompleted}/${totalScheduled})`
    );
    reportLines.push(`- **الأيام المثالية (Perfect Days):** ${perfectDays}`);
    reportLines.push('');
  }

  reportLines.push('## 2. جدول الأيام التفصيلي (Per-Day Summary Table)');
  reportLines.push(
    '| التاريخ (Date) | الإنجاز (Score) | النسبة (%) | الملاحظات (Notes) | الصوتيات (Audio) | الصور (Photos) |'
  );
  reportLines.push('|---|---|---|---|---|---|');

  for (const dObj of structuredDaysJson) {
    const dDate = dObj.date as string;
    const dDone = dObj.completedCount as number;
    const dSched = dObj.scheduledCount as number;
    const dPct = dObj.scorePercent as number;
    const nList = (dObj.noteFiles as string[]) || [];
    const aList =
      (dObj.audioFiles as { fileName: string; status: string }[]) || [];
    const pList =
      (dObj.photoFiles as { fileName: string; status: string }[]) || [];

    reportLines.push(
      `| ${dDate} | ${dDone}/${dSched} | ${dPct}% | ${nList.length} | ${
        aList.map((a) => `${a.fileName} (${a.status})`).join(', ') || '-'
      } | ${
        pList.map((p) => `${p.fileName} (${p.status})`).join(', ') || '-'
      } |`
    );
  }
  reportLines.push('');

  if (config.flags.includeGoals) {
    reportLines.push('## 3. الأهداف وخطواتها (Goals & Steps)');
    if (payload.goals.length === 0) {
      reportLines.push('- لا توجد أهداف مسجلة / Keine Ziele.');
    } else {
      for (const g of payload.goals) {
        reportLines.push(
          `- [${g.done ? 'x' : ' '}] **${g.text}** (${g.scope}: ${g.periodKey})`
        );
        const gSteps = payload.goalSteps.filter((st) => st.goalId === g.id);
        for (const st of gSteps) {
          const pad = st.indent === 1 ? '    ' : '  ';
          reportLines.push(`${pad}- [${st.done ? 'x' : ' '}] ${st.text}`);
        }
      }
    }
    reportLines.push('');
  }

  const reportMd = reportLines.join('\n');
  files.push({ path: 'report.md', content: reportMd });
  files.push({ path: 'entries.csv', content: csvRows.join('\n') });

  const dataJsonObj = {
    app: 'Adaty (عاداتي)',
    version: '7.4',
    exportedAt: new Date().toISOString(),
    period: {
      mode: config.mode,
      labelAr,
      labelDe,
      dates,
    },
    stats: config.flags.includeStats
      ? {
          overallPercent,
          totalCompleted,
          totalScheduled,
          perfectDays,
        }
      : undefined,
    slots: payload.slots,
    habits: config.flags.includeHabits ? payload.habits : undefined,
    goals: config.flags.includeGoals
      ? payload.goals.map((g) => ({
          ...g,
          steps: payload.goalSteps.filter((s) => s.goalId === g.id),
        }))
      : undefined,
    alarmsAndTimers: config.flags.includeAlarmsTimers
      ? {
          alarms: payload.alarms,
          timers: payload.timers,
          timerPresets: payload.timerPresets,
        }
      : undefined,
    freeNoteFiles,
    days: structuredDaysJson,
  };

  files.push({
    path: 'data.json',
    content: JSON.stringify(dataJsonObj, null, 2),
  });

  return {
    files,
    reportMd,
    periodLabelAr: labelAr,
    periodLabelDe: labelDe,
    datesCount: dates.length,
  };
}

export async function runFullZipExport(params: {
  config: ExportConfig;
  payload: ExportDataPayload;
  onProgress?: (pct: number) => void;
  shouldCancel?: () => boolean;
}): Promise<{
  parts: GeneratedZipPart[];
  historyItem: ExportHistoryItem;
} | null> {
  const { config, payload, onProgress, shouldCancel } = params;
  const prepared = prepareExportArchiveFiles(config, payload);

  const dateStamp = toISODate(new Date());
  const baseZipName = `adaty_export_${config.mode}_${dateStamp}`;
  const maxBytes =
    config.splitPartSizeMB > 0 ? config.splitPartSizeMB * 1024 * 1024 : 0;

  const parts = await buildZipArchivesAsync({
    baseZipName,
    files: prepared.files,
    maxPartSizeBytes: maxBytes,
    onProgress,
    shouldCancel,
  });

  if (!parts) return null;

  const totalSize = parts.reduce((sum, p) => sum + p.sizeBytes, 0);
  const historyItem: ExportHistoryItem = {
    id: `exp_${Date.now()}`,
    periodLabelAr: prepared.periodLabelAr,
    periodLabelDe: prepared.periodLabelDe,
    createdAt: new Date().toISOString(),
    sizeBytes: totalSize,
    partsCount: parts.length,
    lightTextOnly: config.flags.lightTextOnly,
    daysCount: prepared.datesCount,
    config,
    cachedReportMd: prepared.reportMd,
  };

  saveExportHistoryItem(historyItem);
  return { parts, historyItem };
}

export function buildCopyForAIPromptAndReport(
  config: ExportConfig,
  payload: ExportDataPayload
): string {
  const { reportMd } = prepareExportArchiveFiles(config, payload);
  const isAr = payload.settings.language === 'ar';

  const promptHeader = isAr
    ? [
        'أنت محلل عادات وإنتاجية خبير. هذا تقرير بياناتي من تطبيق "عاداتي" (Adaty):',
        '- حلل التزامي بالعادات والأهداف خلال هذه الفترة.',
        '- استخرج نقاط القوة، الأيام أو الفترات الأضعف، واقترح ٣ خطوات عملية بسيطة لتحسين التزامي الأسبوع القادم.',
        '-------------------------------------------------------------------',
        '',
      ].join('\n')
    : [
        'Du bist ein erfahrener Gewohnheits- und Produktivitätscoach. Hier ist mein Datenbericht aus der App „Adaty“:',
        '- Analysiere meine Gewohnheiten, Serien und Ziele in diesem Zeitraum.',
        '- Zeige meine Stärken und schwächsten Tageszeiten und gib mir 3 einfache, konkrete Tipps für die nächste Woche.',
        '-------------------------------------------------------------------',
        '',
      ].join('\n');

  return `${promptHeader}${reportMd}`;
}
