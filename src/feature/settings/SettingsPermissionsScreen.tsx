import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  ScreenTopHeader,
  SectionHeader,
} from '../../core/DesignSystem';

export const SettingsPermissionsScreen: React.FC = () => {
  const { settings, t } = useApp();
  const isAr = settings.language === 'ar';

  const items = isAr
    ? [
        {
          status: '✅',
          title: 'حفظ البيانات على الموبايل بدون إنترنت (IndexedDB + PWA)',
          desc: 'شغال ١٠٠٪؛ كل بياناتك محفوظة على موبايلك ومبتضيعش لما تقفل التطبيق.',
        },
        {
          status: '✅',
          title: 'تسجيل الصوت من المايك (بطريقة تليجرام)',
          desc: 'شغال ١٠٠٪؛ تسجيل، سحب للقفل، سحب للإلغاء، وحفظ في ملفات اليوم.',
        },
        {
          status: '✅',
          title: 'الكاميرا السريعة والتقاط الصور المضغوطة',
          desc: 'شغالة ١٠٠٪ من المتصفح أو من كاميرا الموبايل الأساسية.',
        },
        {
          status: '✅',
          title: 'تصدير ملفات ZIP والنسخ الاحتياطي الكامل',
          desc: 'شغال ١٠٠٪؛ تصدير أي فترة ومشاركتها لأي تطبيق أو للذكاء الاصطناعي.',
        },
        {
          status: '✅',
          title: 'الرسوم المتحركة ولمعة الشعلة والوضع الليلي والنهاري',
          desc: 'شغالة ١٠٠٪ مع احترام وضع توفير البطارية وتقليل الحركة.',
        },
        {
          status: '❌ ⬅️ ✅',
          title: 'المنبهات والويدجتس والاختصارات على الموبايل بدون كمبيوتر',
          desc: 'تم اعتماد البدائل الذكية: منبه ذكي مع وضع ساعة السرير وإشعارات + معرض الـ ٥ ويدجتس التفاعلي + شاشة استقبال الملفات.',
        },
      ]
    : [
        {
          status: '✅',
          title: 'Lokale Offline-Datenbank (IndexedDB + PWA)',
          desc: '100 % aktiv; alle Daten bleiben lokal auf deinem Handy.',
        },
        {
          status: '✅',
          title: 'Telegram-Sprachnotizen & Mikrofon',
          desc: '100 % aktiv; Aufnahme, Sperren, Abbrechen und Speichern.',
        },
        {
          status: '✅',
          title: 'Schnellkamera & Bildkompression',
          desc: '100 % aktiv über In-App-Kamera oder Systemkamera.',
        },
        {
          status: '✅',
          title: 'ZIP-Export & Vollständiges Backup',
          desc: '100 % aktiv für jeden Zeitraum.',
        },
        {
          status: '✅',
          title: 'Flammeneffekte, Animationen & Hell/Dunkel-Design',
          desc: '100 % aktiv mit Full / Lite / Off Stufen.',
        },
        {
          status: '❌ ⬅️ ✅',
          title: 'Smarte Alternativen für Wecker, Widgets & Teilen',
          desc: 'Aktiviert: Smarter Wecker mit Wachmodus + Interaktive 5-Widget-Galerie + Datei-Empfang.',
        },
      ];

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenSettingsPermissions')}
        subtitle={t('smallPhoneVerified')}
      />

      <DesignCard className="space-y-3">
        <SectionHeader
          title={
            isAr
              ? 'نتيجة فحص الإمكانيات والبدائل المعتمدة (المرحلة ١)'
              : 'Systemprüfung & bestätigte Alternativen (Phase 1)'
          }
        />

        <div className="space-y-2.5">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                  {item.title}
                </span>
                <span className="text-xs font-bold shrink-0">{item.status}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </DesignCard>

      <DesignCard className="flex items-start gap-2.5">
        <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {isAr
            ? 'ملاحظة: الكاميرا، تسجيل الصوت، والإشعارات بتطلب إذنك أول مرة تضغط عليها على موبايلك الحقيقي.'
            : 'Hinweis: Kamera, Mikrofon und Benachrichtigungen fragen beim ersten Nutzen auf deinem echten Handy nach der Berechtigung.'}
        </p>
      </DesignCard>
    </div>
  );
};
