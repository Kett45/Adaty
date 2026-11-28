import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { useApp } from './AppContext';
import { usePWAInstall } from './usePWAInstall';

export const PWAInstallBanner: React.FC = () => {
  const { t } = useApp();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <div className="rounded-2xl border border-amber-300/70 dark:border-amber-500/30 bg-amber-50/90 dark:bg-amber-950/30 p-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              {t('installTitle')}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
              {t('appSubtitle')}
            </p>
          </div>
        </div>

        {isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
          >
            <Download className="w-4 h-4" />
            <span>{t('installAppBtn')}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white dark:text-slate-100 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            <span>{t('installIOSBtn')}</span>
          </button>
        )}
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t('installTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t('closeBtn')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <p className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70">
                {t('installStep1')}
              </p>
              <p className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70">
                {t('installStep2')}
              </p>
              <p className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70">
                {t('installStep3')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full min-h-[48px] rounded-xl bg-amber-500 text-slate-950 font-bold text-sm active:scale-98 transition"
            >
              {t('closeBtn')}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
