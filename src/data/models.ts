export type Language = 'ar' | 'de';
export type ThemeMode = 'light' | 'dark' | 'system';
export type MotionTier = 'full' | 'lite' | 'off';
export type FirstDayOfWeek = 'saturday' | 'sunday' | 'monday';
export type NumberStyle = 'western' | 'arabic' | 'auto';
export type TimeFormatStyle = '12h' | '24h' | 'auto';

export type ScreenRoute =
  | 'welcome'
  | 'home'
  | 'month'
  | 'week'
  | 'day'
  | 'habits-manager'
  | 'habit-editor'
  | 'goals-list'
  | 'goal-editor'
  | 'notes-list'
  | 'note-editor'
  | 'more'
  | 'clock-hub'
  | 'alarm-editor'
  | 'sound-picker'
  | 'background-picker'
  | 'alarm-ringing'
  | 'city-search'
  | 'photo-viewer'
  | 'audio-player'
  | 'file-opener'
  | 'quick-camera'
  | 'voice-recording'
  | 'stats'
  | 'month-in-review'
  | 'export'
  | 'export-history'
  | 'backup-restore'
  | 'settings'
  | 'settings-language'
  | 'settings-theme'
  | 'settings-sleep'
  | 'settings-slots'
  | 'settings-camera'
  | 'settings-reminders'
  | 'settings-permissions'
  | 'feedback'
  | 'my-feedback'
  | 'share-intake'
  | 'widgets-gallery';

// 1. Slot
export interface Slot {
  id: string;
  nameAr: string;
  nameDe: string;
  time: string; // HH:mm
  order: number;
}

// 2. Habit
export interface Habit {
  id: string;
  name: string;
  type: 'check' | 'number';
  icon: string;
  color: string;
  slotId: string;
  order: number;
  active: boolean;
  createdAt: string;
  targetValue?: number;
  numberPresets: number[];
  scope: 'dayOnly' | 'fromDate' | 'allMonth';
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  timing: 'flexible' | 'timeBound';
  remindIfNotDone: boolean;
  reminderTime: string; // HH:mm
}

// 3. DayEntry
export interface DayEntry {
  id: string; // `${date}_${habitId}`
  date: string; // YYYY-MM-DD
  habitId: string;
  done: boolean;
  numberValue?: number;
  updatedAt: string;
}

// 4. DayNote
export interface DayNote {
  date: string; // YYYY-MM-DD
  text: string;
  updatedAt: string;
}

// 5. Goal & 6. GoalStep
export interface Goal {
  id: string;
  scope: 'month' | 'week' | 'day' | 'open';
  periodKey: string; // e.g. '2026-12', '2026-W49', '2026-12-08', or 'open'
  text: string;
  done: boolean;
  order: number;
  parentGoalId?: string;
  pinned: boolean;
  color: string;
  archived: boolean;
  createdAt: string;
  carriedOverFrom?: string;
  textStyle?: 'normal' | 'bold' | 'italic';
}

export interface GoalStep {
  id: string;
  goalId: string;
  text: string;
  done: boolean;
  order: number;
  indent: 0 | 1;
}

// 7. Alarm
export interface Alarm {
  id: string;
  time: string; // HH:mm
  daysOfWeek: number[]; // empty = once
  label: string;
  emoji: string;
  habitId?: string;
  enabled: boolean;
  soundType: 'system' | 'file' | 'recording';
  soundUri: string;
  backgroundImageUri?: string;
  snoozeMinutes: number;
  snoozeCount: number;
  vibration: boolean;
  volume: number;
  gradualVolume: boolean;
  skipNext: boolean;
}

// 8. Timer & 9. TimerPreset
export interface TimerItem {
  id: string;
  label: string;
  durationMs: number;
  endTimestamp?: number;
  remainingMs: number;
  state: 'idle' | 'running' | 'paused' | 'ringing';
  soundUri: string;
  imageUri?: string;
}

export interface TimerPreset {
  id: string;
  label: string;
  durationMs: number;
}

// 10. Stopwatch & 11. Lap
export interface StopwatchState {
  id: string;
  startTimestamp?: number;
  elapsedMs: number;
  running: boolean;
}

export interface Lap {
  id: string;
  index: number;
  lapMs: number;
  totalMs: number;
}

// 12. City
export interface City {
  id: string;
  nameAr: string;
  nameDe: string;
  timeZoneId: string;
  order: number;
}

// 13. VoiceNote
export interface VoiceNote {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  dataUrl: string;
  durationMs: number;
  createdAt: string;
}

// 14. Photo
export interface Photo {
  id: string;
  date: string; // YYYY-MM-DD
  dataUrl: string;
  caption: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: string;
}

// 15. Note
export interface NoteBlock {
  id: string;
  type: 'paragraph' | 'bullet' | 'checkbox';
  text: string;
  done?: boolean;
  indent: 0 | 1;
  bold?: boolean;
  italic?: boolean;
  heading?: boolean;
}

export interface Note {
  id: string;
  date?: string; // YYYY-MM-DD or undefined for free note
  title: string;
  blocks: NoteBlock[];
  color: string;
  pinned: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

// 16. Attachment
export interface Attachment {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'image' | 'audio' | 'video' | 'pdf' | 'text' | 'file';
  name: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  createdAt: string;
}

// 17. Feedback
export type FeedbackType = 'idea' | 'problem' | 'like';
export type FeedbackStatus = 'new' | 'done';

export interface FeedbackItem {
  id: string;
  type: FeedbackType;
  rating: number; // 1-5
  text: string;
  attachmentDataUrl?: string;
  attachmentName?: string;
  includeBasicInfo: boolean;
  basicInfoSummary?: string;
  status: FeedbackStatus;
  createdAt: string;
}

// 18. Settings
export interface WeekdaySleepWake {
  sleep: string; // HH:mm
  wake: string;  // HH:mm
}

export interface AppSettings {
  id: 'app_settings';
  language: Language;
  theme: ThemeMode;
  motionTier: MotionTier;
  firstDayOfWeek: FirstDayOfWeek;
  numberStyle: NumberStyle;
  timeFormat: TimeFormatStyle;
  allowEditPastDays: boolean;
  allowCheckFutureDays: boolean;
  enableFifthWidget: boolean;
  hasCompletedWelcome: boolean;
  firstInstallDate: string;
  dontAskFeedbackAgain: boolean;
  feedbackContactEmail: string;
  remindersPerDayLimit: number;
  groupedReminders: boolean;
  globalRemindersEnabled: boolean;
  nightlySummaryEnabled: boolean;
  cameraQuality: 'low' | 'medium' | 'high';
  defaultCamera: 'back' | 'front';
  cameraFlash: 'auto' | 'on' | 'off';
  shutterSound: boolean;
  saveCopyToGallery: boolean;
  usePhoneCameraApp: boolean;
  defaultSleepTime: string; // 23:00
  defaultWakeTime: string;  // 06:30
  perWeekdaySleep: Record<number, WeekdaySleepWake>;
}
