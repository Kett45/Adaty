import React from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  MessageSquarePlus,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SecondaryButton,
} from '../../core/DesignSystem';
import { formatDigits } from '../../core/dateUtils';
import { FeedbackItem } from '../../data/models';

export const MyFeedbackScreen: React.FC = () => {
  const {
    settings,
    feedbackList,
    toggleFeedbackStatus,
    deleteFeedback,
    navigate,
    showToast,
    t,
  } = useApp();
  const isAr = settings.language === 'ar';

  const handleExportAllAsText = () => {
    if (feedbackList.length === 0) return;

    const lines: string[] = [
      `=========================================`,
      `Adaty (عاداتي) - User Feedback Export for AI Improvement`,
      `Exported At: ${new Date().toISOString()}`,
      `Total Items: ${feedbackList.length}`,
      `=========================================\n`,
    ];

    feedbackList.forEach((item, idx) => {
      lines.push(
        `#${idx + 1} [${item.type.toUpperCase()}] | Status: ${item.status.toUpperCase()} | Rating: ${item.rating}/5`
      );
      lines.push(`Date: ${item.createdAt}`);
      lines.push(`Message: ${item.text}`);
      if (item.basicInfoSummary) {
        lines.push(`Device Info: ${item.basicInfoSummary}`);
      }
      if (item.attachmentName) {
        lines.push(`Attached Image: ${item.attachmentName}`);
      }
      lines.push(`-----------------------------------------\n`);
    });

    const blob = new Blob([lines.join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `adaty_my_feedback_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(
      isAr
        ? 'تم تحميل ملف الآراء النصي بنجاح!'
        : 'Feedback-Textdatei heruntergeladen!'
    );
  };

  const getTypeLabel = (type: FeedbackItem['type']) => {
    if (type === 'idea') return t('fbTypeIdea');
    if (type === 'problem') return t('fbTypeProblem');
    return t('fbTypeLike');
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenMyFeedback')}
        subtitle={`${formatDigits(
          feedbackList.length,
          settings.language,
          settings.numberStyle
        )} · ${t('smallPhoneVerified')}`}
        rightSlot={
          <SecondaryButton
            onClick={() => navigate('feedback')}
            className="min-h-[42px] px-3 py-1.5 text-xs"
          >
            <MessageSquarePlus className="w-4 h-4 text-amber-500" />
            <span>+</span>
          </SecondaryButton>
        }
      />

      {feedbackList.length > 0 && (
        <PrimaryButton onClick={handleExportAllAsText} className="w-full">
          <Download className="w-4 h-4 shrink-0" />
          <span className="truncate">{t('myFeedbackExportBtn')}</span>
        </PrimaryButton>
      )}

      {feedbackList.length === 0 ? (
        <DesignCard className="text-center py-8 px-4">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
            {t('myFeedbackEmpty')}
          </p>
          <PrimaryButton
            onClick={() => navigate('feedback')}
            className="mt-4 mx-auto"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>{t('screenFeedback')}</span>
          </PrimaryButton>
        </DesignCard>
      ) : (
        <div className="space-y-3">
          {feedbackList.map((item) => {
            const isDone = item.status === 'done';
            return (
              <DesignCard key={item.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-bold text-amber-600 dark:text-amber-400 truncate">
                      {getTypeLabel(item.type)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-0.5 font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {formatDigits(
                        item.rating,
                        settings.language,
                        settings.numberStyle
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">
                      {isDone ? t('fbStatusDone') : t('fbStatusNew')}
                    </span>
                  </div>
                  <span className="tabular-nums text-[11px] shrink-0">
                    {item.createdAt.slice(0, 10)}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                  {item.text}
                </p>

                {item.attachmentDataUrl && (
                  <img
                    src={item.attachmentDataUrl}
                    alt={item.attachmentName || 'Feedback attachment'}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-44 object-cover rounded-xl border border-slate-200 dark:border-slate-800"
                  />
                )}

                {item.basicInfoSummary && (
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                    {item.basicInfoSummary}
                  </p>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFeedbackStatus(item.id)}
                    className="min-h-[42px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 active:scale-95 transition"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-500" />
                    )}
                    <span>{t('fbToggleStatusBtn')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteFeedback(item.id)}
                    className="min-h-[42px] px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{t('fbDeleteBtn')}</span>
                  </button>
                </div>
              </DesignCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
