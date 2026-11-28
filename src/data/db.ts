import {
  Alarm,
  AppSettings,
  Attachment,
  City,
  DayEntry,
  DayNote,
  FeedbackItem,
  Goal,
  GoalStep,
  Habit,
  Lap,
  Note,
  Photo,
  Slot,
  StopwatchState,
  TimerItem,
  TimerPreset,
  VoiceNote,
} from './models';

const DB_NAME = 'adaty_local_db_v1';
const DB_VERSION = 1;

export const STORE_NAMES = [
  'slots',
  'habits',
  'dayEntries',
  'dayNotes',
  'goals',
  'goalSteps',
  'alarms',
  'timers',
  'timerPresets',
  'stopwatch',
  'laps',
  'cities',
  'voiceNotes',
  'photos',
  'notes',
  'attachments',
  'feedback',
  'settings',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app_settings',
  language: 'ar',
  theme: 'dark',
  motionTier: 'full',
  firstDayOfWeek: 'saturday',
  numberStyle: 'auto',
  timeFormat: 'auto',
  allowEditPastDays: true,
  allowCheckFutureDays: false,
  enableFifthWidget: true,
  hasCompletedWelcome: false,
  firstInstallDate: new Date().toISOString(),
  dontAskFeedbackAgain: false,
  feedbackContactEmail: '',
  remindersPerDayLimit: 3,
  groupedReminders: true,
  globalRemindersEnabled: true,
  nightlySummaryEnabled: true,
  cameraQuality: 'medium',
  defaultCamera: 'back',
  cameraFlash: 'auto',
  shutterSound: true,
  saveCopyToGallery: false,
  usePhoneCameraApp: false,
  defaultSleepTime: '23:00',
  defaultWakeTime: '06:30',
  perWeekdaySleep: {
    0: { sleep: '23:00', wake: '06:30' },
    1: { sleep: '23:00', wake: '06:30' },
    2: { sleep: '23:00', wake: '06:30' },
    3: { sleep: '23:00', wake: '06:30' },
    4: { sleep: '23:30', wake: '07:00' },
    5: { sleep: '23:30', wake: '07:30' },
    6: { sleep: '23:00', wake: '06:30' },
  },
};

export const DEFAULT_SLOTS: Slot[] = [
  {
    id: 'slot_morning',
    nameAr: 'بداية اليوم',
    nameDe: 'Tagesbeginn',
    time: '07:00',
    order: 0,
  },
  {
    id: 'slot_midday',
    nameAr: 'منتصف اليوم',
    nameDe: 'Mittag',
    time: '12:00',
    order: 1,
  },
  {
    id: 'slot_evening',
    nameAr: 'نهاية اليوم',
    nameDe: 'Tagesende',
    time: '20:00',
    order: 2,
  },
];

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      const keyMap: Record<StoreName, string> = {
        slots: 'id',
        habits: 'id',
        dayEntries: 'id',
        dayNotes: 'date',
        goals: 'id',
        goalSteps: 'id',
        alarms: 'id',
        timers: 'id',
        timerPresets: 'id',
        stopwatch: 'id',
        laps: 'id',
        cities: 'id',
        voiceNotes: 'id',
        photos: 'id',
        notes: 'id',
        attachments: 'id',
        feedback: 'id',
        settings: 'id',
      };

      for (const storeName of STORE_NAMES) {
        if (!db.objectStoreNames.contains(storeName)) {
          const store = db.createObjectStore(storeName, {
            keyPath: keyMap[storeName],
          });
          // Add indexes on date columns so any month or range loads instantly
          if (['dayEntries', 'voiceNotes', 'photos', 'notes', 'attachments'].includes(storeName)) {
            store.createIndex('by_date', 'date', { unique: false });
          }
        }
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

export async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const raw = localStorage.getItem(`adaty_fallback_${storeName}`);
    return raw ? JSON.parse(raw) : [];
  }
}

export async function getByIdFromStore<T>(storeName: StoreName, id: string): Promise<T | undefined> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const all = await getAllFromStore<Record<string, unknown>>(storeName);
    return all.find((item) => item.id === id || item.date === id) as T | undefined;
  }
}

export async function putInStore<T>(storeName: StoreName, value: T): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(value);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const all = await getAllFromStore<Record<string, unknown>>(storeName);
    const valObj = value as unknown as Record<string, unknown>;
    const key = (valObj.id || valObj.date) as string;
    const filtered = all.filter((i) => (i.id || i.date) !== key);
    filtered.push(valObj);
    localStorage.setItem(`adaty_fallback_${storeName}`, JSON.stringify(filtered));
  }
}

export async function deleteFromStore(storeName: StoreName, id: string): Promise<void> {
  try {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    const all = await getAllFromStore<Record<string, unknown>>(storeName);
    const filtered = all.filter((i) => (i.id || i.date) !== id);
    localStorage.setItem(`adaty_fallback_${storeName}`, JSON.stringify(filtered));
  }
}

export async function initializeDatabaseDefaults(): Promise<{
  settings: AppSettings;
  slots: Slot[];
  feedbackList: FeedbackItem[];
}> {
  let settings = await getByIdFromStore<AppSettings>('settings', 'app_settings');
  if (!settings) {
    settings = DEFAULT_SETTINGS;
    await putInStore('settings', settings);
  }

  let slots = await getAllFromStore<Slot>('slots');
  if (slots.length === 0) {
    for (const slot of DEFAULT_SLOTS) {
      await putInStore('slots', slot);
    }
    slots = DEFAULT_SLOTS;
  } else {
    slots.sort((a, b) => a.order - b.order);
  }

  const feedbackList = await getAllFromStore<FeedbackItem>('feedback');
  feedbackList.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return { settings, slots, feedbackList };
}

// Type-safe helper exports for future phases
export type DatabaseCollections = {
  slots: Slot[];
  habits: Habit[];
  dayEntries: DayEntry[];
  dayNotes: DayNote[];
  goals: Goal[];
  goalSteps: GoalStep[];
  alarms: Alarm[];
  timers: TimerItem[];
  timerPresets: TimerPreset[];
  stopwatch: StopwatchState[];
  laps: Lap[];
  cities: City[];
  voiceNotes: VoiceNote[];
  photos: Photo[];
  notes: Note[];
  attachments: Attachment[];
  feedback: FeedbackItem[];
  settings: AppSettings[];
};

export async function exportAllDatabaseStores(): Promise<DatabaseCollections> {
  const result = {} as DatabaseCollections;
  for (const storeName of STORE_NAMES) {
    const items = await getAllFromStore<unknown>(storeName);
    (result as Record<string, unknown[]>)[storeName] = items;
  }
  return result;
}

export async function restoreAllDatabaseStores(
  collections: Partial<DatabaseCollections>
): Promise<void> {
  const db = await openDatabase();
  for (const storeName of STORE_NAMES) {
    const items = (collections as Record<string, unknown[]>)[storeName];
    if (!Array.isArray(items)) continue;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const item of items) {
        if (item && typeof item === 'object') {
          store.put(item);
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

