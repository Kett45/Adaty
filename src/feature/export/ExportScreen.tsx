import React from 'react';
import { Download } from 'lucide-react';
import { PhasePlaceholderScreen } from '../../core/DesignSystem';

export const ExportScreen: React.FC = () => (
  <PhasePlaceholderScreen
    titleKey="screenExport"
    phaseNumber={10}
    icon={Download}
    featuresAr={[
      'تصدير أي فترة (يوم، أسبوع، شهر، سنة، أو أيام محددة) في ملف ZIP واحد كامل',
      'يحتوي على README.txt و report.md و data.json و entries.csv ومجلدات الأيام بالصوت والصور',
      'زر "نسخ للذكاء الاصطناعي" مع مفتاح نسخة خفيفة بدون وسائط',
    ]}
    featuresDe={[
      'Flexibler ZIP-Export für jeden Zeitraum (Tag, Woche, Monat, Jahr, Auswahl)',
      'Enthält README.txt, report.md, data.json, entries.csv & Tagesordner',
      '"Für KI kopieren"-Taste & Schalter für reine Textversion',
    ]}
    relatedScreens={[
      { labelKey: 'screenExportHistory', route: 'export-history' },
      { labelKey: 'screenBackupRestore', route: 'backup-restore' },
    ]}
  />
);
