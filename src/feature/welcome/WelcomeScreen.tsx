import React from 'react';
import {
  CheckCircle2,
  Globe,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  SegmentedButtons,
} from '../../core/DesignSystem';
import { PWAInstallBanner } from '../../core/PWAInstallBanner';
import { Language, ThemeMode } from '../../data/models';
import { AnimatedMascotAvatar } from '../streak/FlameMascotComponents';

export const WelcomeScreen: React.FC = () => {
  const { settings, setLanguage, setTheme, updateSettings, navigate, t } =
    useApp();

  const handleStart = async () => {
    await updateSettings({ hasCompletedWelcome: true });
    navigate('home');
  };

  return (
    <div className="space-y-4 py-2">
      <PWAInstallBanner />

      <DesignCard className="text-center py-6 px-4">
        {/* Friendly Animated Nano Banana Flame Mascot for 360x640 screen */}
        <div className="flex justify-center mb-3">
          <AnimatedMascotAvatar
            level="normal"
            mood="happy"
            isFrozen={false}
            motionTier={settings.motionTier}
            size="lg"
          />
        </div>

        <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
          {t('welcomeTitle')}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 max-w-md mx-auto leading-relaxed">
          {t('welcomeDesc')}
        </p>

        <div className="mt-4 space-y-2 text-start max-w-md mx-auto">
          {[
            t('welcomeFeature1'),
            t('welcomeFeature2'),
            t('welcomeFeature3'),
          ].map((feat, idx) => (
            <div
              key={idx}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {feat}
              </span>
            </div>
          ))}
        </div>
      </DesignCard>

      {/* Block 2: Live Language Switcher */}
      <DesignCard>
        <div className="flex items-center gap-2 mb-2.5">
          <Globe className="w-4 h-4 text-amber-500" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t('welcomeLangLabel')}
          </h2>
        </div>
        <SegmentedButtons
          value={settings.language}
          onChange={(val) => setLanguage(val as Language)}
          options={[
            { value: 'ar', label: t('langArabic') },
            { value: 'de', label: t('langGerman') },
          ]}
        />
      </DesignCard>

      {/* Block 3: Live Theme Switcher */}
      <DesignCard>
        <div className="flex items-center gap-2 mb-2.5">
          {settings.theme === 'dark' ? (
            <Moon className="w-4 h-4 text-amber-400" />
          ) : (
            <Sun className="w-4 h-4 text-amber-500" />
          )}
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {t('welcomeThemeLabel')}
          </h2>
        </div>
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

      {/* Block 4: Start CTA */}
      <PrimaryButton onClick={handleStart} className="w-full">
        <Sparkles className="w-4 h-4" />
        <span>{t('welcomeStartBtn')}</span>
      </PrimaryButton>
    </div>
  );
};
