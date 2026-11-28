import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  Clock,
  Download,
  FileText,
  FolderHeart,
  Globe,
  History,
  LayoutGrid,
  MessageSquareHeart,
  MessageSquareText,
  Mic,
  Moon,
  PieChart,
  RefreshCw,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
} from '../../core/DesignSystem';
import { ScreenRoute } from '../../data/models';
import { StringKey } from '../../resources/strings';
import { formatDigits } from '../../core/dateUtils';

interface MenuRouteItem {
  route: ScreenRoute;
  titleKey: StringKey;
  phase: number;
  icon: React.ElementType;
}

export const MoreScreen: React.FC = () => {
  const { settings, navigate, t } = useApp();
  const isAr = settings.language === 'ar';

  const sections: { titleKey: StringKey; items: MenuRouteItem[] }[] = [
    {
      titleKey: 'moreSecSystem',
      items: [
        { route: 'feedback', titleKey: 'screenFeedback', phase: 1, icon: MessageSquareHeart },
        { route: 'my-feedback', titleKey: 'screenMyFeedback', phase: 1, icon: MessageSquareText },
        { route: 'settings', titleKey: 'screenSettings', phase: 1, icon: Settings },
        { route: 'settings-language', titleKey: 'screenSettingsLanguage', phase: 1, icon: Globe },
        { route: 'settings-theme', titleKey: 'screenSettingsTheme', phase: 1, icon: Moon },
        { route: 'settings-sleep', titleKey: 'screenSettingsSleep', phase: 1, icon: Clock },
        { route: 'settings-slots', titleKey: 'screenSettingsSlots', phase: 1, icon: Calendar },
        { route: 'settings-camera', titleKey: 'screenSettingsCamera', phase: 1, icon: Camera },
        { route: 'settings-reminders', titleKey: 'screenSettingsReminders', phase: 1, icon: Bell },
        { route: 'settings-permissions', titleKey: 'screenSettingsPermissions', phase: 1, icon: ShieldCheck },
        { route: 'welcome', titleKey: 'screenWelcome', phase: 1, icon: Sparkles },
      ],
    },
    {
      titleKey: 'moreSecCore',
      items: [
        { route: 'home', titleKey: 'screenHome', phase: 2, icon: Sparkles },
        { route: 'habits-manager', titleKey: 'screenHabitsManager', phase: 2, icon: FolderHeart },
        { route: 'habit-editor', titleKey: 'screenHabitEditor', phase: 2, icon: FolderHeart },
        { route: 'goals-list', titleKey: 'screenGoalsList', phase: 3, icon: Target },
        { route: 'goal-editor', titleKey: 'screenGoalEditor', phase: 3, icon: Target },
        { route: 'notes-list', titleKey: 'screenNotesList', phase: 3, icon: FileText },
        { route: 'note-editor', titleKey: 'screenNoteEditor', phase: 3, icon: FileText },
        { route: 'month', titleKey: 'screenMonth', phase: 4, icon: Calendar },
        { route: 'week', titleKey: 'screenWeek', phase: 4, icon: Calendar },
        { route: 'day', titleKey: 'screenDay', phase: 4, icon: Calendar },
        { route: 'share-intake', titleKey: 'screenShareIntake', phase: 4, icon: Share2 },
      ],
    },
    {
      titleKey: 'moreSecClock',
      items: [
        { route: 'clock-hub', titleKey: 'screenClockHub', phase: 5, icon: Clock },
        { route: 'alarm-editor', titleKey: 'screenAlarmEditor', phase: 5, icon: Bell },
        { route: 'sound-picker', titleKey: 'screenSoundPicker', phase: 6, icon: Mic },
        { route: 'background-picker', titleKey: 'screenBackgroundPicker', phase: 6, icon: Camera },
        { route: 'alarm-ringing', titleKey: 'screenAlarmRinging', phase: 6, icon: Bell },
        { route: 'city-search', titleKey: 'screenCitySearch', phase: 6, icon: Globe },
        { route: 'voice-recording', titleKey: 'screenVoiceRecording', phase: 8, icon: Mic },
        { route: 'quick-camera', titleKey: 'screenQuickCamera', phase: 8, icon: Camera },
        { route: 'photo-viewer', titleKey: 'screenPhotoViewer', phase: 8, icon: Camera },
        { route: 'audio-player', titleKey: 'screenAudioPlayer', phase: 8, icon: Mic },
        { route: 'file-opener', titleKey: 'screenFileOpener', phase: 8, icon: FileText },
      ],
    },
    {
      titleKey: 'moreSecStats',
      items: [
        { route: 'widgets-gallery', titleKey: 'screenWidgetsGallery', phase: 7, icon: LayoutGrid },
        { route: 'stats', titleKey: 'screenStats', phase: 10, icon: PieChart },
        { route: 'month-in-review', titleKey: 'screenMonthInReview', phase: 10, icon: Sparkles },
        { route: 'export', titleKey: 'screenExport', phase: 10, icon: Download },
        { route: 'export-history', titleKey: 'screenExportHistory', phase: 10, icon: History },
        { route: 'backup-restore', titleKey: 'screenBackupRestore', phase: 10, icon: RefreshCw },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('moreTitle')}
        subtitle={t('smallPhoneVerified')}
      />

      {sections.map((sec) => (
        <DesignCard key={sec.titleKey}>
          <SectionHeader title={t(sec.titleKey)} />
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {sec.items.map((item) => {
              const IconComp = item.icon;
              const phaseStr = formatDigits(
                item.phase,
                settings.language,
                settings.numberStyle
              );
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className="w-full min-h-[52px] py-2.5 px-2 flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {t(item.titleKey)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {isAr ? `المرحلة ${phaseStr}` : `Phase ${phaseStr}`}
                      </p>
                    </div>
                  </div>
                  {isAr ? (
                    <ArrowLeft className="w-4 h-4 text-slate-400 shrink-0" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </DesignCard>
      ))}
    </div>
  );
};
