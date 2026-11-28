import React from 'react';
import { RefreshCw } from 'lucide-react';
import { PhasePlaceholderScreen } from '../../core/DesignSystem';

export const BackupRestoreScreen: React.FC = () => (
  <PhasePlaceholderScreen
    titleKey="screenBackupRestore"
    phaseNumber={10}
    icon={RefreshCw}
    featuresAr={[
      'نسخ احتياطي كامل لكل بيانات التطبيق والتسجيلات والصور في ملف محلي واحد',
      'استعادة النسخة الاحتياطية بأمان على نفس الموبايل أو موبايل جديد',
    ]}
    featuresDe={[
      'Vollständiges lokales Backup inklusive Sprachnotizen und Fotos',
      'Sichere Wiederherstellung auf diesem oder einem neuen Smartphone',
    ]}
    relatedScreens={[{ labelKey: 'screenExport', route: 'export' }]}
  />
);
