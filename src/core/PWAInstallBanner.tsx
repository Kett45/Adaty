import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Github, Smartphone, X } from 'lucide-react';
import { useApp } from './AppContext';
import { usePWAInstall } from './usePWAInstall';

const GITHUB_REPO_STORAGE_KEY = 'adaty_github_repo_slug_v1';

export const PWAInstallBanner: React.FC = () => {
  const { settings, t } = useApp();
  const isAr = settings.language === 'ar';
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [showDirectModal, setShowDirectModal] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('apk') === 'download' ||
      params.get('download') === 'apk' ||
      window.location.hash.includes('apk') ||
      window.location.hash.includes('تنزيل')
    );
  });

  const [githubRepoSlug, setGithubRepoSlug] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('repo');
    if (fromUrl) return fromUrl;
    return localStorage.getItem(GITHUB_REPO_STORAGE_KEY) || '';
  });

  useEffect(() => {
    if (githubRepoSlug.trim()) {
      localStorage.setItem(GITHUB_REPO_STORAGE_KEY, githubRepoSlug.trim());
    }
  }, [githubRepoSlug]);

  const cleanSlug = githubRepoSlug
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\/+$/, '');

  const directGithubApkUrl = cleanSlug
    ? cleanSlug.includes('/')
      ? `https://github.com/${cleanSlug}/releases/latest/download/Adaty.apk`
      : `https://github.com/${cleanSlug}/adaty/releases/latest/download/Adaty.apk`
    : '';

  const handleConfirmDirectInstall = async () => {
    if (directGithubApkUrl) {
      window.location.href = directGithubApkUrl;
      return;
    }
    if (isInstallable) {
      await install();
      setShowDirectModal(false);
    }
  };

  if (isInstalled && !showDirectModal) {
    return null;
  }

  return (
    <>
      {!isInstalled && (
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

          <button
            type="button"
            onClick={() => {
              if (isInstallable) {
                install();
              } else {
                setShowDirectModal(true);
              }
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
          >
            <Download className="w-4 h-4" />
            <span>{isAr ? 'تنزيل وتثبيت APK' : t('installAppBtn')}</span>
          </button>
        </div>
      )}

      {showDirectModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-amber-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-11 h-11 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold shadow-md">
                  <Download className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {isAr
                      ? 'تنزيل وتثبيت تطبيق عاداتي (Adaty)'
                      : 'Adaty APK herunterladen & installieren'}
                  </h3>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                    {isAr
                      ? 'نسخة موقّعة كاملة تعمل بدون إنترنت (v1.0.0)'
                      : 'Vollständige signierte Offline-Version (v1.0.0)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDirectModal(false)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t('closeBtn')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Option 1: One-tap Direct Install on Android */}
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {isAr
                    ? 'التثبيت المباشر كحزمة تطبيق على الهاتف:'
                    : 'Direkte App-Installation auf dem Smartphone:'}
                </span>
              </div>
              {isInstallable ? (
                <button
                  type="button"
                  onClick={handleConfirmDirectInstall}
                  className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-98 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isAr
                      ? 'موافق — تثبيت التطبيق مباشرة الآن'
                      : 'Jetzt direkt installieren'}
                  </span>
                </button>
              ) : (
                <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <p className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                    {t('installStep1')}
                  </p>
                  <p className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                    {t('installStep2')}
                  </p>
                </div>
              )}
            </div>

            {/* Option 2: Direct Signed Adaty.apk from GitHub Releases */}
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-800 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Github className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {isAr
                    ? 'تنزيل ملف Adaty.apk الموقّع مباشرة من جيت هاب:'
                    : 'Signierte Adaty.apk direkt von GitHub laden:'}
                </span>
              </div>

              <input
                type="text"
                dir="ltr"
                value={githubRepoSlug}
                onChange={(e) => setGithubRepoSlug(e.target.value)}
                placeholder="username/adaty"
                className="w-full min-h-[44px] rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-3 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />

              {directGithubApkUrl ? (
                <a
                  href={directGithubApkUrl}
                  download="Adaty.apk"
                  className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-md active:scale-98 transition"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isAr
                      ? 'موافق — تنزيل Adaty.apk مباشرة الآن'
                      : 'Adaty.apk jetzt direkt herunterladen'}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {isAr
                    ? 'اكتب اسم حسابك أو اسم المستودع على جيت هاب بالأعلى ليظهر زر التنزيل المباشر لملف Adaty.apk الموقّع فوراً.'
                    : 'Gib oben deinen GitHub-Namen ein, um den direkten Download-Button für Adaty.apk zu aktivieren.'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
