import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, Github, Smartphone, X } from 'lucide-react';
import { useApp } from './AppContext';
import { usePWAInstall } from './usePWAInstall';

const GITHUB_REPO_STORAGE_KEY = 'adaty_github_repo_slug_v1';
const DEFAULT_GITHUB_REPO = 'Kett45/Adaty';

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
    if (typeof window === 'undefined') return DEFAULT_GITHUB_REPO;
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('repo');
    if (fromUrl) return fromUrl;
    return localStorage.getItem(GITHUB_REPO_STORAGE_KEY) || DEFAULT_GITHUB_REPO;
  });

  useEffect(() => {
    if (githubRepoSlug.trim()) {
      localStorage.setItem(GITHUB_REPO_STORAGE_KEY, githubRepoSlug.trim());
    }
  }, [githubRepoSlug]);

  const cleanSlug =
    githubRepoSlug
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\/+$/, '') || DEFAULT_GITHUB_REPO;

  const repoPath = cleanSlug.includes('/') ? cleanSlug : `${cleanSlug}/Adaty`;
  const directRawApkUrl = `https://github.com/${repoPath}/raw/main/releases/Adaty.apk`;
  const directReleaseApkUrl = `https://github.com/${repoPath}/releases/latest/download/Adaty.apk`;

  const handleConfirmDirectInstall = async () => {
    if (isInstallable) {
      await install();
      setShowDirectModal(false);
      return;
    }
    window.location.href = directRawApkUrl;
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
            onClick={() => setShowDirectModal(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
          >
            <Download className="w-4 h-4" />
            <span>{isAr ? 'تنزيل APK المباشر' : t('installAppBtn')}</span>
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
                      ? 'تنزيل تطبيق عاداتي (Adaty.apk)'
                      : 'Adaty.apk direkt herunterladen'}
                  </h3>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-bold">
                    {isAr
                      ? 'نسخة أندرويد موقّعة كاملة تعمل بدون إنترنت'
                      : 'Vollständige signierte Android-APK'}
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

            {/* Option 1: Direct Signed Adaty.apk from Kett45/Adaty */}
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-950/80 border border-emerald-500/40 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Github className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {isAr
                    ? 'تنزيل ملف Adaty.apk الموقّع مباشرة من جيت هاب:'
                    : 'Signierte Adaty.apk direkt von GitHub laden:'}
                </span>
              </div>

              <a
                href={directRawApkUrl}
                download="Adaty.apk"
                className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-md active:scale-98 transition"
              >
                <Download className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'تنزيل Adaty.apk المباشر (Raw Release)'
                    : 'Adaty.apk direkt herunterladen'}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href={directReleaseApkUrl}
                download="Adaty.apk"
                className="w-full min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs flex items-center justify-center gap-2 active:scale-98 transition"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {isAr
                    ? 'رابط بديل مباشر (GitHub Latest Release)'
                    : 'Alternativer Download-Link'}
                </span>
              </a>
            </div>

            {/* Option 2: Instant Install without APK wait */}
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {isAr
                    ? 'أو التثبيت الفوري الآن بدون انتظار:'
                    : 'Oder sofortige App-Installation:'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleConfirmDirectInstall}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow active:scale-98 transition"
              >
                <Smartphone className="w-4 h-4" />
                <span>
                  {isAr
                    ? 'تثبيت فوري على شاشة الهاتف'
                    : 'Sofort auf dem Startbildschirm installieren'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
