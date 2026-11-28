import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  Clock,
  Globe,
  MessageSquareHeart,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
} from '../../core/DesignSystem';
import { ScreenRoute } from '../../data/models';
import { StringKey } from '../../resources/strings';

export const SettingsScreen: React.FC = () => {
  const { settings, updateSettings, navigate, t } = useApp();
  const isAr = settings.language === 'ar';

  const subScreens: {
    route: ScreenRoute;
    titleKey: StringKey;
    valueText: string;
    icon: React.ElementType;
  }[] = [
    {
      route: 'settings-language',
      titleKey: 'screenSettingsLanguage',
      valueText: settings.language === 'ar' ? 'العربية' : 'Deutsch',
      icon: Globe,
    },
    {
      route: 'settings-theme',
      titleKey: 'screenSettingsTheme',
      valueText: `${settings.theme} · ${settings.motionTier}`,
      icon: Moon,
    },
    {
      route: 'settings-sleep',
      titleKey: 'screenSettingsSleep',
      valueText: `${settings.defaultSleepTime} → ${settings.defaultWakeTime}`,
      icon: Clock,
    },
    {
      route: 'settings-slots',
      titleKey: 'screenSettingsSlots',
      valueText: isAr ? '٣ فترات يومية' : '3 Tagesabschnitte',
      icon: Calendar,
    },
    {
      route: 'settings-camera',
      titleKey: 'screenSettingsCamera',
      valueText: settings.cameraQuality,
      icon: Camera,
    },
    {
      route: 'settings-reminders',
      titleKey: 'screenSettingsReminders',
      valueText: `${settings.remindersPerDayLimit} / ${isAr ? 'يوم' : 'Tag'}`,
      icon: Bell,
    },
    {
      route: 'settings-permissions',
      titleKey: 'screenSettingsPermissions',
      valueText: '✅ / ❌',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenSettings')}
        subtitle={t('smallPhoneVerified')}
      />

      {/* Sub-screens Navigation List */}
      <DesignCard>
        <SectionHeader
          title={isAr ? 'أقسام الإعدادات المتخصصة' : 'Einstellungsbereiche'}
        />
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {subScreens.map((sub) => {
            const IconComp = sub.icon;
            return (
              <button
                key={sub.route}
                type="button"
                onClick={() => navigate(sub.route)}
                className="w-full min-h-[52px] py-2.5 px-2 flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {t(sub.titleKey)}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {sub.valueText}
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

      {/* Confirmed Phase 1 Decisions Toggles */}
      <DesignCard className="space-y-2">
        <SectionHeader
          title={
            isAr
              ? 'قواعد الأيام والويدجت الخامسة'
              : 'Tagesregeln & 5. Kombi-Widget'
          }
        />
        <AdatySwitchRow
          checked={settings.allowEditPastDays}
          onChange={(val) => updateSettings({ allowEditPastDays: val })}
          label={t('allowPastLabel')}
        />
        <AdatySwitchRow
          checked={settings.allowCheckFutureDays}
          onChange={(val) => updateSettings({ allowCheckFutureDays: val })}
          label={t('allowFutureLabel')}
        />
        <AdatySwitchRow
          checked={settings.enableFifthWidget}
          onChange={(val) => updateSettings({ enableFifthWidget: val })}
          label={t('fifthWidgetLabel')}
        />
      </DesignCard>

      {/* Feedback Contact Email Setting */}
      <DesignCard className="space-y-3">
        <div className="flex items-center gap-2">
          <MessageSquareHeart className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t('feedbackEmailLabel')}
          </h2>
        </div>
        <input
          type="email"
          value={settings.feedbackContactEmail}
          onChange={(e) =>
            updateSettings({ feedbackContactEmail: e.target.value })
          }
          placeholder={t('feedbackEmailPlaceholder')}
          className="w-full min-h-[48px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
        />
      </DesignCard>
    </div>
  );
};
