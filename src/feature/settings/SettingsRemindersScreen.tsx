import React from 'react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
  SegmentedButtons,
} from '../../core/DesignSystem';

export const SettingsRemindersScreen: React.FC = () => {
  const { settings, updateSettings, t } = useApp();
  const isAr = settings.language === 'ar';

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenSettingsReminders')}
        subtitle={t('smallPhoneVerified')}
      />

      <DesignCard className="space-y-3">
        <AdatySwitchRow
          checked={settings.globalRemindersEnabled}
          onChange={(val) => updateSettings({ globalRemindersEnabled: val })}
          label={
            isAr
              ? 'تفعيل التذكيرات الذكية للعادات'
              : 'Smarte Erinnerungen aktivieren'
          }
        />
        <AdatySwitchRow
          checked={settings.groupedReminders}
          onChange={(val) => updateSettings({ groupedReminders: val })}
          label={
            isAr
              ? 'تجميع العادات المتبقية في إشعار واحد هادئ'
              : 'Offene Gewohnheiten in einer Benachrichtigung bündeln'
          }
        />
        <AdatySwitchRow
          checked={settings.nightlySummaryEnabled}
          onChange={(val) => updateSettings({ nightlySummaryEnabled: val })}
          label={
            isAr
              ? 'ملخص المساء اليومي لنتيجة اليوم'
              : 'Abendliche Tageszusammenfassung'
          }
        />
      </DesignCard>

      <DesignCard>
        <SectionHeader
          title={
            isAr
              ? 'أقصى عدد للتذكيرات في اليوم الواحد'
              : 'Maximale Erinnerungen pro Tag'
          }
        />
        <SegmentedButtons
          value={String(settings.remindersPerDayLimit)}
          onChange={(val) =>
            updateSettings({ remindersPerDayLimit: Number(val) })
          }
          options={[
            { value: '1', label: isAr ? 'تذكير واحد (١)' : '1 pro Tag' },
            { value: '3', label: isAr ? '٣ تذكيرات (افتراضي)' : '3 pro Tag (Standard)' },
            { value: '5', label: isAr ? '٥ تذكيرات' : '5 pro Tag' },
          ]}
        />
      </DesignCard>
    </div>
  );
};
