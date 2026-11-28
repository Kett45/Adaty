import React from 'react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
  SegmentedButtons,
} from '../../core/DesignSystem';
import { MotionTier, ThemeMode } from '../../data/models';

export const SettingsThemeScreen: React.FC = () => {
  const { settings, setTheme, setMotionTier, t } = useApp();
  const isAr = settings.language === 'ar';

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenSettingsTheme')}
        subtitle={t('smallPhoneVerified')}
      />

      <DesignCard>
        <SectionHeader title={t('welcomeThemeLabel')} />
        <SegmentedButtons
          value={settings.theme}
          onChange={(val) => setTheme(val as ThemeMode)}
          options={[
            { value: 'dark', label: t('themeDark') },
            { value: 'light', label: t('themeLight') },
            { value: 'system', label: t('themeSystem') },
          ]}
        />
      </DesignCard>

      <DesignCard>
        <SectionHeader
          title={
            isAr
              ? 'مستوى الحركة والرسوم المتحركة'
              : 'Animationsstufe & Bewegung'
          }
          subtitle={
            isAr
              ? 'يحترم إعداد تقليل الحركة في الموبايل تلقائياً'
              : 'Berücksichtigt automatisch die System-Bewegungseinstellungen'
          }
        />
        <SegmentedButtons
          value={settings.motionTier}
          onChange={(val) => setMotionTier(val as MotionTier)}
          options={[
            { value: 'full', label: t('motionFull') },
            { value: 'lite', label: t('motionLite') },
            { value: 'off', label: t('motionOff') },
          ]}
        />
      </DesignCard>
    </div>
  );
};
