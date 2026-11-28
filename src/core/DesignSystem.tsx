import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { useApp } from './AppContext';
import { formatDigits } from './dateUtils';
import { StringKey } from '../resources/strings';
import { ScreenRoute } from '../data/models';

export const DesignCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 ${className}`}
  >
    {children}
  </div>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex items-center justify-between gap-2 mb-3">
    <div className="min-w-0">
      <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
        {title}
      </h2>
      {subtitle && (
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
          {subtitle}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);

export const PrimaryButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
}> = ({
  onClick,
  children,
  disabled = false,
  className = '',
  type = 'button',
}) => (
  <button
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={`min-h-[48px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition ${className}`}
  >
    {children}
  </button>
);

export const SecondaryButton: React.FC<{
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ onClick, children, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition ${className}`}
  >
    {children}
  </button>
);

export const AdatyCheckbox: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
  sublabel?: string;
}> = ({ checked, onChange, label, sublabel }) => (
  <button
    type="button"
    onClick={onChange}
    className="w-full min-h-[48px] py-2 px-3 rounded-xl flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/60 active:scale-[0.99] transition"
  >
    <div className="min-w-0 flex-1">
      <p
        className={`text-sm font-semibold truncate transition ${
          checked
            ? 'line-through text-slate-400 dark:text-slate-500'
            : 'text-slate-900 dark:text-slate-100'
        }`}
      >
        {label}
      </p>
      {sublabel && (
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
          {sublabel}
        </p>
      )}
    </div>
    <div
      className={`w-6 h-6 rounded-lg flex items-center justify-center border transition shrink-0 ${
        checked
          ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950 scale-105'
          : 'border-slate-300 dark:border-slate-600 bg-transparent'
      }`}
    >
      {checked && <Check className="w-4 h-4 stroke-[2.5]" />}
    </div>
  </button>
);

export const AdatySwitchRow: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}> = ({ checked, onChange, label, description }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className="w-full min-h-[52px] py-2.5 px-3 rounded-xl flex items-center justify-between gap-3 text-start hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
  >
    <div className="min-w-0 flex-1">
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
        {label}
      </p>
      {description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
          {description}
        </p>
      )}
    </div>
    <div
      className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
        checked
          ? 'bg-amber-500 justify-end'
          : 'bg-slate-300 dark:bg-slate-700 justify-start'
      }`}
    >
      <div className="w-5 h-5 rounded-full bg-white shadow-xs transition-transform" />
    </div>
  </button>
);

export const SegmentedButtons: React.FC<{
  options: { value: string; label: string }[];
  value: string;
  onChange: (val: string) => void;
}> = ({ options, value, onChange }) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`min-h-[48px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 border transition active:scale-[0.98] ${
            active
              ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
              : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <span className="truncate">{opt.label}</span>
          {active && <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0" />}
        </button>
      );
    })}
  </div>
);

export const ScreenTopHeader: React.FC<{
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
}> = ({ title, subtitle, onBack, rightSlot }) => {
  const { settings, goBack, t } = useApp();
  const isAr = settings.language === 'ar';

  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack || goBack}
          className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition shrink-0"
          aria-label={t('backBtn')}
        >
          {isAr ? (
            <ArrowRight className="w-5 h-5" />
          ) : (
            <ArrowLeft className="w-5 h-5" />
          )}
        </button>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
};

export const PhasePlaceholderScreen: React.FC<{
  titleKey: StringKey;
  phaseNumber: number;
  icon: React.ElementType;
  featuresAr: string[];
  featuresDe: string[];
  relatedScreens?: { labelKey: StringKey; route: ScreenRoute }[];
}> = ({
  titleKey,
  phaseNumber,
  icon: IconComponent,
  featuresAr,
  featuresDe,
  relatedScreens = [],
}) => {
  const { settings, navigate, goBack, t } = useApp();
  const isAr = settings.language === 'ar';
  const features = isAr ? featuresAr : featuresDe;
  const phaseNumFormatted = formatDigits(
    phaseNumber,
    settings.language,
    settings.numberStyle
  );

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t(titleKey)}
        subtitle={`${t('plannedInPhase')} ${phaseNumFormatted}`}
        onBack={goBack}
      />

      <DesignCard className="text-center py-6 px-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center mx-auto mb-3">
          <IconComponent className="w-7 h-7" />
        </div>

        <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
          {t(titleKey)}
        </h2>

        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {t('plannedInPhase')} {phaseNumFormatted} · {t('smallPhoneVerified')}
        </p>

        <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 max-w-md mx-auto leading-relaxed">
          {t('screenReadyPlaceholder')}
        </p>

        <div className="mt-5 text-start max-w-md mx-auto space-y-2">
          {features.map((feat, idx) => (
            <div
              key={idx}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 flex items-center gap-2.5"
            >
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200 leading-snug">
                {feat}
              </span>
            </div>
          ))}
        </div>
      </DesignCard>

      {relatedScreens.length > 0 && (
        <DesignCard>
          <SectionHeader
            title={
              isAr
                ? 'شاشات مرتبطة في نفس القسم'
                : 'Zugehörige Bildschirme in diesem Bereich'
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {relatedScreens.map((rel) => (
              <SecondaryButton
                key={rel.route}
                onClick={() => navigate(rel.route)}
                className="justify-between"
              >
                <span className="truncate">{t(rel.labelKey)}</span>
                {isAr ? (
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                ) : (
                  <ArrowRight className="w-4 h-4 shrink-0" />
                )}
              </SecondaryButton>
            ))}
          </div>
        </DesignCard>
      )}
    </div>
  );
};
