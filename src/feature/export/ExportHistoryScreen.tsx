import React from 'react';
import { History } from 'lucide-react';
import { PhasePlaceholderScreen } from '../../core/DesignSystem';

export const ExportHistoryScreen: React.FC = () => (
  <PhasePlaceholderScreen
    titleKey="screenExportHistory"
    phaseNumber={10}
    icon={History}
    featuresAr={[
      'قائمة بالتصديرات السابقة (الفترة، الحجم، والتاريخ)',
      'إعادة مشاركة أي ملف تصدير سابق أو حذفه بدون المساس ببيانات التطبيق',
    ]}
    featuresDe={[
      'Liste früherer Exporte (Zeitraum, Dateigröße und Datum)',
      'Erneut teilen oder löschen, ohne App-Daten zu verändern',
    ]}
    relatedScreens={[{ labelKey: 'screenExport', route: 'export' }]}
  />
);
