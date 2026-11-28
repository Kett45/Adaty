import React from 'react';
import { PieChart } from 'lucide-react';
import { PhasePlaceholderScreen } from '../../core/DesignSystem';

export const StatsScreen: React.FC = () => (
  <PhasePlaceholderScreen
    titleKey="screenStats"
    phaseNumber={10}
    icon={PieChart}
    featuresAr={[
      'إحصائيات شهرية محلية بدون ذكاء اصطناعي: نسبة الإنجاز، أفضل وأضعف الأيام والعادات',
      'الرسم البياني الشهري (بديل مقياس الورقة ٢-١٨) وحلقات إنجاز الأهداف',
      'استنتاجات مكتوبة بلغة عربية وألمانية بسيطة',
    ]}
    featuresDe={[
      'Lokale Monatsstatistiken: Erfolgsquote, beste & schwächste Tage und Gewohnheiten',
      'Monats-Punktediagramm & Ziel-Fortschrittsringe',
      'Klare Zusammenfassungen auf Deutsch und Arabisch',
    ]}
    relatedScreens={[{ labelKey: 'screenMonthInReview', route: 'month-in-review' }]}
  />
);
