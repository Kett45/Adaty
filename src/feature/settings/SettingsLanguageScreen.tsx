import React from 'react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
  SegmentedButtons,
} from '../../core/DesignSystem';
import {
  FirstDayOfWeek,
  Language,
  NumberStyle,
  TimeFormatStyle,
} from '../../data/models';

export const SettingsLanguageScreen: React.FC = () => {
  const { settings, setLanguage, updateSettings, t } = useApp();
  const isAr = settings.language === 'ar';

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenSettingsLanguage')}
        subtitle={t('smallPhoneVerified')}
      />

      <DesignCard>
        <SectionHeader title={t('welcomeLangLabel')} />
        <SegmentedButtons
          value={settings.language}
          onChange={(val) => setLanguage(val as Language)}
          options={[
            { value: 'ar', label: t('langArabic') },
            { value: 'de', label: t('langGerman') },
          ]}
        />
      </DesignCard>

      <DesignCard>
        <SectionHeader
          title={isAr ? 'بداية الأسبوع' : 'Erster Tag der Woche'}
        />
        <SegmentedButtons
          value={settings.firstDayOfWeek}
          onChange={(val) =>
            updateSettings({ firstDayOfWeek: val as FirstDayOfWeek })
          }
          options={[
            { value: 'saturday', label: t('firstDaySat') },
            { value: 'sunday', label: t('firstDaySun') },
            { value: 'monday', label: t('firstDayMon') },
          ]}
        />
      </DesignCard>

      <DesignCard>
        <SectionHeader title={isAr ? 'شكل الأرقام' : 'Zahlenformat'} />
        <SegmentedButtons
          value={settings.numberStyle}
          onChange={(val) =>
            updateSettings({ numberStyle: val as NumberStyle })
          }
          options={[
            { value: 'auto', label: t('numAuto') },
            { value: 'arabic', label: t('numArabic') },
            { value: 'western', label: t('numWestern') },
          ]}
        />
      </DesignCard>

      <DesignCard>
        <SectionHeader title={isAr ? 'نظام عرض الوقت' : 'Zeitformat'} />
        <SegmentedButtons
          value={settings.timeFormat}
          onChange={(val) =>
            updateSettings({ timeFormat: val as TimeFormatStyle })
          }
          options={[
            { value: 'auto', label: t('timeAuto') },
            { value: '12h', label: t('time12') },
            { value: '24h', label: t('time24') },
          ]}
        />
      </DesignCard>
    </div>
  );
};
