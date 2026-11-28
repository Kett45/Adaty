import React from 'react';
import { Sparkles } from 'lucide-react';
import { PhasePlaceholderScreen } from '../../core/DesignSystem';

export const MonthInReviewScreen: React.FC = () => (
  <PhasePlaceholderScreen
    titleKey="screenMonthInReview"
    phaseNumber={10}
    icon={Sparkles}
    featuresAr={[
      'كروت قصصية قابلة للسحب لأي شهر (نسبة الإنجاز، الأيام المثالية، أطول شعلة)',
      'توليد صورة جاهزة للمشاركة مع مفتاح خصوصية لإخفاء أسماء العادات والملاحظات',
    ]}
    featuresDe={[
      'Wischbare Story-Karten für jeden Monat (Quote, perfekte Tage, längste Serie)',
      'Teilbares Monatsbild mit Datenschutz-Schalter für Gewohnheitsnamen',
    ]}
    relatedScreens={[{ labelKey: 'screenStats', route: 'stats' }]}
  />
);
