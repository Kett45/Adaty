import React from 'react';
import { Camera, FileText, FolderHeart, Mic } from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
  SegmentedButtons,
} from '../../core/DesignSystem';
import { toISODate } from '../../core/dateUtils';

export const SettingsCameraScreen: React.FC = () => {
  const {
    settings,
    updateSettings,
    openNoteEditor,
    openVoiceRecordingForContext,
    openQuickCameraForContext,
    openHabitEditor,
    t,
  } = useApp();
  const isAr = settings.language === 'ar';

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenSettingsCamera')}
        subtitle={t('smallPhoneVerified')}
      />

      <DesignCard className="space-y-4">
        <div>
          <SectionHeader
            title={
              isAr ? 'جودة ضغط الصور السريعة' : 'Bildqualität der Schnellkamera'
            }
          />
          <SegmentedButtons
            value={settings.cameraQuality}
            onChange={(val) =>
              updateSettings({
                cameraQuality: val as 'low' | 'medium' | 'high',
              })
            }
            options={[
              { value: 'low', label: isAr ? 'منخفضة (خفيفة)' : 'Niedrig' },
              {
                value: 'medium',
                label: isAr ? 'متوسطة (١٦٠٠ بكسل)' : 'Mittel (1600px)',
              },
              { value: 'high', label: isAr ? 'عالية' : 'Hoch' },
            ]}
          />
        </div>

        <div>
          <SectionHeader
            title={isAr ? 'الكاميرا الافتراضية' : 'Standardkamera'}
          />
          <SegmentedButtons
            value={settings.defaultCamera}
            onChange={(val) =>
              updateSettings({ defaultCamera: val as 'back' | 'front' })
            }
            options={[
              { value: 'back', label: isAr ? 'الخلفية' : 'Rückkamera' },
              { value: 'front', label: isAr ? 'الأمامية' : 'Frontkamera' },
            ]}
          />
        </div>

        <div>
          <SectionHeader title={isAr ? 'وضع الفلاش' : 'Blitzmodus'} />
          <SegmentedButtons
            value={settings.cameraFlash}
            onChange={(val) =>
              updateSettings({ cameraFlash: val as 'auto' | 'on' | 'off' })
            }
            options={[
              { value: 'auto', label: t('camFlashAuto') },
              { value: 'on', label: t('camFlashOn') },
              { value: 'off', label: t('camFlashOff') },
            ]}
          />
        </div>
      </DesignCard>

      <DesignCard className="space-y-2">
        <AdatySwitchRow
          checked={settings.shutterSound}
          onChange={(val) => updateSettings({ shutterSound: val })}
          label={isAr ? 'صوت الالتقاط' : 'Auslöserton'}
        />
        <AdatySwitchRow
          checked={settings.saveCopyToGallery}
          onChange={(val) => updateSettings({ saveCopyToGallery: val })}
          label={
            isAr
              ? 'حفظ نسخة إضافية في معرض صور الموبايل'
              : 'Kopie in der Handy-Galerie speichern'
          }
        />
        <AdatySwitchRow
          checked={settings.usePhoneCameraApp}
          onChange={(val) => updateSettings({ usePhoneCameraApp: val })}
          label={
            isAr
              ? 'استخدام تطبيق كاميرا الموبايل الأساسي بدلاً من الكاميرا الداخلية'
              : 'Standard-Kamera-App des Handys verwenden'
          }
        />
      </DesignCard>

      {/* Phase 8: 4 App Icon Shortcuts Quick Launcher & Tester */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={t('shortcutsCardTitle')}
          subtitle={t('shortcutsCardSub')}
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => openNoteEditor(null, toISODate(new Date()))}
            className="min-h-[46px] px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-start active:scale-95 transition"
          >
            <FileText className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">{t('shortcutNewNote')}</span>
          </button>

          <button
            type="button"
            onClick={openVoiceRecordingForContext}
            className="min-h-[46px] px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-start active:scale-95 transition"
          >
            <Mic className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">{t('shortcutRecordVoice')}</span>
          </button>

          <button
            type="button"
            onClick={openQuickCameraForContext}
            className="min-h-[46px] px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-start active:scale-95 transition"
          >
            <Camera className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">{t('shortcutQuickPhoto')}</span>
          </button>

          <button
            type="button"
            onClick={() => openHabitEditor(null, null)}
            className="min-h-[46px] px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2 text-start active:scale-95 transition"
          >
            <FolderHeart className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">{t('shortcutNewHabit')}</span>
          </button>
        </div>
      </DesignCard>
    </div>
  );
};
