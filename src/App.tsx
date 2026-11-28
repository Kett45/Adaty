import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AppProvider, useApp } from './core/AppContext';
import { FixedTopBar } from './core/FixedTopBar';
import { BottomNavBar } from './core/BottomNavBar';
import { getMotionConfig } from './core/animationSystem';

// All 33 separate screen modules
import { WelcomeScreen } from './feature/welcome/WelcomeScreen';
import { HomeScreen } from './feature/home/HomeScreen';
import { MonthScreen } from './feature/calendar/MonthScreen';
import { WeekScreen } from './feature/calendar/WeekScreen';
import { DayScreen } from './feature/calendar/DayScreen';
import { HabitsManagerScreen } from './feature/habits/HabitsManagerScreen';
import { HabitEditorScreen } from './feature/habits/HabitEditorScreen';
import { GoalsListScreen } from './feature/goals/GoalsListScreen';
import { GoalEditorScreen } from './feature/goals/GoalEditorScreen';
import { NotesListScreen } from './feature/notes/NotesListScreen';
import { NoteEditorScreen } from './feature/notes/NoteEditorScreen';
import { MoreScreen } from './feature/more/MoreScreen';
import { ClockHubScreen } from './feature/clock/ClockHubScreen';
import { AlarmEditorScreen } from './feature/clock/AlarmEditorScreen';
import { SoundPickerScreen } from './feature/clock/SoundPickerScreen';
import { BackgroundPickerScreen } from './feature/clock/BackgroundPickerScreen';
import { AlarmRingingScreen } from './feature/clock/AlarmRingingScreen';
import { CitySearchScreen } from './feature/clock/CitySearchScreen';
import { PhotoViewerScreen } from './feature/media/PhotoViewerScreen';
import { AudioPlayerScreen } from './feature/media/AudioPlayerScreen';
import { FileOpenerScreen } from './feature/media/FileOpenerScreen';
import { QuickCameraScreen } from './feature/media/QuickCameraScreen';
import { VoiceRecordingScreen } from './feature/media/VoiceRecordingScreen';
import { StatsScreen } from './feature/stats/StatsScreen';
import { MonthInReviewScreen } from './feature/stats/MonthInReviewScreen';
import { ExportScreen } from './feature/export/ExportScreen';
import { ExportHistoryScreen } from './feature/export/ExportHistoryScreen';
import { BackupRestoreScreen } from './feature/export/BackupRestoreScreen';
import { SettingsScreen } from './feature/settings/SettingsScreen';
import { SettingsLanguageScreen } from './feature/settings/SettingsLanguageScreen';
import { SettingsThemeScreen } from './feature/settings/SettingsThemeScreen';
import { SettingsSleepScreen } from './feature/settings/SettingsSleepScreen';
import { SettingsSlotsScreen } from './feature/settings/SettingsSlotsScreen';
import { SettingsCameraScreen } from './feature/settings/SettingsCameraScreen';
import { SettingsRemindersScreen } from './feature/settings/SettingsRemindersScreen';
import { SettingsPermissionsScreen } from './feature/settings/SettingsPermissionsScreen';
import { FeedbackScreen } from './feature/feedback/FeedbackScreen';
import { MyFeedbackScreen } from './feature/feedback/MyFeedbackScreen';
import { ShareIntakeScreen } from './feature/share/ShareIntakeScreen';
import { WidgetsGalleryScreen } from './feature/widgets/WidgetsGalleryScreen';

const MainShell: React.FC = () => {
  const { settings, currentScreen, isLoading, toastMessage, toastAction, showToast } =
    useApp();
  const motionCfg = getMotionConfig(settings.motionTier);
  const isAr = settings.language === 'ar';
  const slideOffset =
    motionCfg.tier === 'off' ? 0 : isAr ? -14 : 14;

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'welcome':
        return <WelcomeScreen />;
      case 'home':
        return <HomeScreen />;
      case 'month':
        return <MonthScreen />;
      case 'week':
        return <WeekScreen />;
      case 'day':
        return <DayScreen />;
      case 'habits-manager':
        return <HabitsManagerScreen />;
      case 'habit-editor':
        return <HabitEditorScreen />;
      case 'goals-list':
        return <GoalsListScreen />;
      case 'goal-editor':
        return <GoalEditorScreen />;
      case 'notes-list':
        return <NotesListScreen />;
      case 'note-editor':
        return <NoteEditorScreen />;
      case 'more':
        return <MoreScreen />;
      case 'clock-hub':
        return <ClockHubScreen />;
      case 'alarm-editor':
        return <AlarmEditorScreen />;
      case 'sound-picker':
        return <SoundPickerScreen />;
      case 'background-picker':
        return <BackgroundPickerScreen />;
      case 'alarm-ringing':
        return <AlarmRingingScreen />;
      case 'city-search':
        return <CitySearchScreen />;
      case 'photo-viewer':
        return <PhotoViewerScreen />;
      case 'audio-player':
        return <AudioPlayerScreen />;
      case 'file-opener':
        return <FileOpenerScreen />;
      case 'quick-camera':
        return <QuickCameraScreen />;
      case 'voice-recording':
        return <VoiceRecordingScreen />;
      case 'stats':
        return <StatsScreen />;
      case 'month-in-review':
        return <MonthInReviewScreen />;
      case 'export':
        return <ExportScreen />;
      case 'export-history':
        return <ExportHistoryScreen />;
      case 'backup-restore':
        return <BackupRestoreScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'settings-language':
        return <SettingsLanguageScreen />;
      case 'settings-theme':
        return <SettingsThemeScreen />;
      case 'settings-sleep':
        return <SettingsSleepScreen />;
      case 'settings-slots':
        return <SettingsSlotsScreen />;
      case 'settings-camera':
        return <SettingsCameraScreen />;
      case 'settings-reminders':
        return <SettingsRemindersScreen />;
      case 'settings-permissions':
        return <SettingsPermissionsScreen />;
      case 'feedback':
        return <FeedbackScreen />;
      case 'my-feedback':
        return <MyFeedbackScreen />;
      case 'share-intake':
        return <ShareIntakeScreen />;
      case 'widgets-gallery':
        return <WidgetsGalleryScreen />;
      default:
        return <HomeScreen />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <div className="w-10 h-10 rounded-2xl bg-amber-500 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <FixedTopBar />

      {/* Main scrollable content area with 16px side padding and bottom reserve for bottom bar */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 pt-4 pb-24 overflow-x-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen}
            initial={{ opacity: 0, x: slideOffset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -slideOffset }}
            transition={{
              duration: motionCfg.screenSlideDuration / 1000,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {renderActiveScreen()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Non-intrusive Toast notification with optional Undo action above bottom nav */}
      {toastMessage && (
        <div className="fixed bottom-16 left-4 right-4 z-50 flex justify-center pointer-events-none">
          <div className="px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold shadow-lg max-w-sm flex items-center justify-between gap-3 pointer-events-auto">
            <span className="truncate">{toastMessage}</span>
            {toastAction && (
              <button
                type="button"
                onClick={() => {
                  toastAction.onAction();
                  showToast(
                    settings.language === 'ar'
                      ? 'تم التراجع بنجاح'
                      : 'Rückgängig gemacht'
                  );
                }}
                className="px-2.5 py-1 rounded-lg bg-amber-500 dark:bg-slate-950 text-slate-950 dark:text-amber-400 text-xs font-extrabold shrink-0 active:scale-95 transition"
              >
                {toastAction.label}
              </button>
            )}
          </div>
        </div>
      )}

      <BottomNavBar />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainShell />
    </AppProvider>
  );
}
