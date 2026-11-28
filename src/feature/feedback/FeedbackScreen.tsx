import React, { useState } from 'react';
import {
  Camera,
  Check,
  ImagePlus,
  ListChecks,
  MessageSquareHeart,
  Send,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SecondaryButton,
  SegmentedButtons,
} from '../../core/DesignSystem';
import { FeedbackItem, FeedbackType } from '../../data/models';
import { formatDigits } from '../../core/dateUtils';

export const FeedbackScreen: React.FC = () => {
  const { settings, feedbackList, addFeedback, navigate, showToast, t } =
    useApp();
  const isAr = settings.language === 'ar';

  const [type, setType] = useState<FeedbackType>('idea');
  const [rating, setRating] = useState<number>(5);
  const [text, setText] = useState<string>('');
  const [includeBasicInfo, setIncludeBasicInfo] = useState<boolean>(true);
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<
    string | undefined
  >(undefined);
  const [attachmentName, setAttachmentName] = useState<string | undefined>(
    undefined
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentDataUrl(reader.result);
        setAttachmentName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const getBasicDeviceInfo = (): string => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    return `Adaty v1.0 (Phase 1) | Lang: ${settings.language.toUpperCase()} | Theme: ${settings.theme} | Viewport: ${width}x${height}`;
  };

  const saveFeedbackItem = async (shareAfterSave: boolean) => {
    const trimmed = text.trim();
    if (!trimmed) {
      setErrorMsg(t('fbEmptyTextError'));
      return;
    }
    setErrorMsg(null);

    const basicInfoSummary = includeBasicInfo
      ? getBasicDeviceInfo()
      : undefined;

    const newItem: FeedbackItem = {
      id: `fb_${Date.now()}`,
      type,
      rating,
      text: trimmed,
      attachmentDataUrl,
      attachmentName,
      includeBasicInfo,
      basicInfoSummary,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    await addFeedback(newItem);
    showToast(t('fbSavedSuccess'));

    if (shareAfterSave) {
      const typeLabel =
        type === 'idea'
          ? t('fbTypeIdea')
          : type === 'problem'
          ? t('fbTypeProblem')
          : t('fbTypeLike');
      const shareBody = [
        `[${t('appName')} - ${typeLabel}]`,
        `⭐ ${rating}/5`,
        trimmed,
        basicInfoSummary ? `\n---\n${basicInfoSummary}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      if (navigator.share) {
        try {
          await navigator.share({
            title: `${t('appName')} Feedback`,
            text: shareBody,
          });
        } catch {
          // User dismissed share sheet; item is already saved locally
        }
      } else if (settings.feedbackContactEmail) {
        const subject = encodeURIComponent(`${t('appName')} - ${typeLabel}`);
        const body = encodeURIComponent(shareBody);
        window.location.href = `mailto:${settings.feedbackContactEmail}?subject=${subject}&body=${body}`;
      }
    }

    setText('');
    setAttachmentDataUrl(undefined);
    setAttachmentName(undefined);
    navigate('my-feedback');
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenFeedback')}
        subtitle={t('smallPhoneVerified')}
        rightSlot={
          <button
            type="button"
            onClick={() => navigate('my-feedback')}
            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
          >
            <ListChecks className="w-4 h-4 shrink-0" />
            <span>
              {t('fbViewMyListBtn')} (
              {formatDigits(
                feedbackList.length,
                settings.language,
                settings.numberStyle
              )}
              )
            </span>
          </button>
        }
      />

      {/* Block 1: Feedback Type & Star Rating */}
      <DesignCard className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('feedbackHeader')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t('feedbackSub')}
            </p>
          </div>
        </div>

        <SegmentedButtons
          value={type}
          onChange={(val) => setType(val as FeedbackType)}
          options={[
            { value: 'idea', label: t('fbTypeIdea') },
            { value: 'problem', label: t('fbTypeProblem') },
            { value: 'like', label: t('fbTypeLike') },
          ]}
        />

        <div>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
            {t('fbRatingLabel')}
          </p>
          <div className="flex items-center justify-between gap-1 max-w-xs">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= rating;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center border transition active:scale-90 ${
                    active
                      ? 'bg-amber-500/15 border-amber-500 text-amber-500'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-400'
                  }`}
                  aria-label={`${star} stars`}
                >
                  <Star
                    className={`w-6 h-6 ${active ? 'fill-amber-500' : ''}`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </DesignCard>

      {/* Block 2: Free Text & Screenshot Upload */}
      <DesignCard className="space-y-3">
        <label className="block">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {t('fbTextLabel')}
          </span>
          <textarea
            rows={4}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder={t('fbTextPlaceholder')}
            className="mt-1.5 w-full rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
          />
        </label>

        {errorMsg && (
          <p className="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl">
            {errorMsg}
          </p>
        )}

        <div>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            {t('fbPhotoLabel')}
          </p>

          {!attachmentDataUrl ? (
            <label className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition">
              <ImagePlus className="w-4 h-4 text-amber-500" />
              <span>{t('fbPhotoPickBtn')}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          ) : (
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={attachmentDataUrl}
                  alt={attachmentName || 'Screenshot'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">
                  {attachmentName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAttachmentDataUrl(undefined);
                  setAttachmentName(undefined);
                }}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('fbPhotoRemoveBtn')}</span>
              </button>
            </div>
          )}
        </div>

        <AdatySwitchRow
          checked={includeBasicInfo}
          onChange={setIncludeBasicInfo}
          label={t('fbBasicInfoLabel')}
          description={includeBasicInfo ? getBasicDeviceInfo() : undefined}
        />
      </DesignCard>

      {/* Block 3: Save & Share Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <PrimaryButton
          onClick={() => saveFeedbackItem(true)}
          className="w-full"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span>{t('fbSubmitSaveShareBtn')}</span>
        </PrimaryButton>

        <SecondaryButton
          onClick={() => saveFeedbackItem(false)}
          className="w-full"
        >
          <Check className="w-4 h-4 text-amber-500 shrink-0" />
          <span>{t('fbSubmitSaveOnlyBtn')}</span>
        </SecondaryButton>
      </div>

      {isAr && (
        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
          كل رأي بتكتبه بيتحفظ على موبايلك وتقدر تصدره كملف نصي في أي وقت.
        </p>
      )}
    </div>
  );
};
