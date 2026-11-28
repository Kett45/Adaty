import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BatteryCharging,
  Calendar,
  Flame,
  Layers,
  LayoutGrid,
  Link2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  AdatySwitchRow,
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import { formatDigits, toISODate } from '../../core/dateUtils';
import {
  getMonthKeyFromISO,
  getWeekNumberAndKey,
} from '../../core/goalNoteUtils';
import {
  CombinedMonthGoalsWidgetCard,
  MonthCalendarWidgetCard,
  MonthGoalsWidgetCard,
  TodayHabitsWidgetCard,
  WeekGoalsWidgetCard,
} from './WidgetCards';
import {
  buildDefaultWidgetInstances,
  loadActiveWidgets,
  saveActiveWidgets,
  WidgetInstance,
  WidgetSize,
  WidgetType,
} from './widgetStorage';

export const WidgetsGalleryScreen: React.FC = () => {
  const { settings, updateSettings, showToast, t } = useApp();
  const isAr = settings.language === 'ar';

  const [todayISO, setTodayISO] = useState<string>(() =>
    toISODate(new Date())
  );
  const [widgets, setWidgets] = useState<WidgetInstance[]>(() =>
    loadActiveWidgets(settings.firstDayOfWeek, settings.enableFifthWidget)
  );
  const [editMode, setEditMode] = useState<boolean>(false);
  const [showPickerModal, setShowPickerModal] = useState<boolean>(false);

  // Midnight rollover check on focus / visibility change (Zero background polling!)
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      const currentISO = toISODate(new Date());
      if (currentISO !== todayISO) {
        setTodayISO(currentISO);
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityOrFocus
      );
    };
  }, [todayISO]);

  // Sync 5th combined widget when enableFifthWidget setting toggles
  useEffect(() => {
    setWidgets((prev) => {
      const hasFifth = prev.some((w) => w.type === 'combined-month-goals');
      if (settings.enableFifthWidget && !hasFifth) {
        const currentMonthKey = getMonthKeyFromISO(todayISO);
        const { weekKey: currentWeekKey } = getWeekNumberAndKey(
          todayISO,
          settings.firstDayOfWeek
        );
        const updated: WidgetInstance[] = [
          ...prev,
          {
            id: `w_combined_${Date.now()}`,
            type: 'combined-month-goals',
            size: 'large',
            monthKey: currentMonthKey,
            weekKey: currentWeekKey,
            order: prev.length,
          },
        ];
        saveActiveWidgets(updated);
        return updated;
      }
      return prev;
    });
  }, [settings.enableFifthWidget, settings.firstDayOfWeek, todayISO]);

  const handleUpdateWidget = (
    id: string,
    partial: Partial<WidgetInstance>
  ) => {
    setWidgets((prev) => {
      const next = prev.map((w) => (w.id === id ? { ...w, ...partial } : w));
      saveActiveWidgets(next);
      return next;
    });
  };

  const handleAddWidgetFromPicker = (
    type: WidgetType,
    defaultSize: WidgetSize = 'medium'
  ) => {
    const currentMonthKey = getMonthKeyFromISO(todayISO);
    const { weekKey: currentWeekKey } = getWeekNumberAndKey(
      todayISO,
      settings.firstDayOfWeek
    );
    const newInstance: WidgetInstance = {
      id: `w_${type}_${Date.now()}`,
      type,
      size: defaultSize,
      monthKey: currentMonthKey,
      weekKey: currentWeekKey,
      order: widgets.length,
    };
    const next = [...widgets, newInstance];
    setWidgets(next);
    saveActiveWidgets(next);
    setShowPickerModal(false);
    showToast(t('widgetAddedToast'));
  };

  const handleRemoveWidget = (id: string) => {
    const next = widgets.filter((w) => w.id !== id);
    setWidgets(next);
    saveActiveWidgets(next);
    showToast(t('widgetRemovedToast'));
  };

  const handleMoveWidget = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= widgets.length) return;
    const copy = [...widgets];
    const temp = copy[index];
    copy[index] = copy[targetIdx];
    copy[targetIdx] = temp;
    const normalized = copy.map((w, idx) => ({ ...w, order: idx }));
    setWidgets(normalized);
    saveActiveWidgets(normalized);
  };

  const handleResetDefaults = () => {
    const defaults = buildDefaultWidgetInstances(
      settings.firstDayOfWeek,
      settings.enableFifthWidget
    );
    setWidgets(defaults);
    saveActiveWidgets(defaults);
    setEditMode(false);
    showToast(t('savedToast'));
  };

  const handleCopyShortcutLink = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?action=widgets`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      }
      showToast(t('widgetShortcutCopiedToast'));
    } catch {
      showToast(t('widgetShortcutCopiedToast'));
    }
  };

  const catalogItems: {
    type: WidgetType;
    title: string;
    desc: string;
    defaultSize: WidgetSize;
    icon: React.ElementType;
    previewBadgeAr: string;
    previewBadgeDe: string;
  }[] = [
    {
      type: 'month-calendar',
      title: t('widget1Title'),
      desc: t('widget1Desc'),
      defaultSize: 'medium',
      icon: Calendar,
      previewBadgeAr: '٤×٣ · أرقام أسابيع + ألوان الأيام',
      previewBadgeDe: '4×3 · KW + Statusfarben',
    },
    {
      type: 'today-habits',
      title: t('widget2Title'),
      desc: t('widget2Desc'),
      defaultSize: 'medium',
      icon: Flame,
      previewBadgeAr: '٤×٣ · تعليم فوري باللون الأسود + أرقام',
      previewBadgeDe: '4×3 · Sofort-Check + Zahlenwähler',
    },
    {
      type: 'month-goals',
      title: t('widget3Title'),
      desc: t('widget3Desc'),
      defaultSize: 'medium',
      icon: Target,
      previewBadgeAr: '٤×٢ · شريط تقدم + خطوات ٣/٥',
      previewBadgeDe: '4×2 · Fortschritt + Schritte 3/5',
    },
    {
      type: 'week-goals',
      title: t('widget4Title'),
      desc: t('widget4Desc'),
      defaultSize: 'medium',
      icon: Target,
      previewBadgeAr: '٤×٢ · رقم الأسبوع + قائمة تحقق',
      previewBadgeDe: '4×2 · Kalenderwoche + Checkliste',
    },
    {
      type: 'combined-month-goals',
      title: t('widget5Title'),
      desc: t('widget5Desc'),
      defaultSize: 'large',
      icon: Layers,
      previewBadgeAr: '٤×٥ · الشهر كامل + أهداف الشهر تحتيه',
      previewBadgeDe: '4×5 · Monatsraster + Ziele darunter',
    },
  ];

  const getWidgetLabel = (type: WidgetType): string => {
    const found = catalogItems.find((c) => c.type === type);
    return found ? found.title : '';
  };

  return (
    <div className="space-y-3.5">
      <ScreenTopHeader
        title={t('widgetsTitle')}
        subtitle={t('widgetsSubtitle')}
      />

      {/* Top Toolbar: Add Widget Picker + Resize/Reorder Mode + Direct Shortcut */}
      <DesignCard className="p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowPickerModal(true)}
            className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-amber-500 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-xs active:scale-95 transition"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{t('widgetPickerBtn')}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEditMode((prev) => !prev)}
              className={`min-h-[42px] px-3 py-2 rounded-2xl text-xs font-extrabold flex items-center gap-1.5 transition active:scale-95 ${
                editMode
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                {editMode ? t('widgetDoneLayoutBtn') : t('widgetEditLayoutBtn')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyShortcutLink}
              className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center active:scale-95 transition"
              title={
                isAr
                  ? 'نسخ رابط مباشر للويدجتس'
                  : 'Direktlink zu den Widgets kopieren'
              }
            >
              <Link2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Battery & Honest Limits Summary Strip */}
        <div className="px-2.5 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2">
          <BatteryCharging className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-extrabold text-emerald-900 dark:text-emerald-200 leading-snug">
              {t('widgetBatteryBadge')}
            </p>
            <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 leading-snug">
              {t('widgetHonestLimitsNote')}
            </p>
          </div>
        </div>
      </DesignCard>

      {/* Active Widgets Board */}
      {widgets.length === 0 ? (
        <DesignCard className="py-8 px-4 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <LayoutGrid className="w-6 h-6" />
          </div>
          <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {isAr
              ? 'لم تقم بإضافة ويدجتس بعد. أضف ويدجت أو استعد الـ ٥ ويدجتس الافتراضية.'
              : 'Noch keine Widgets aktiv. Füge ein Widget hinzu oder stelle die 5 Standard-Widgets wieder her.'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
            <PrimaryButton onClick={() => setShowPickerModal(true)}>
              <Plus className="w-4 h-4" />
              <span>{t('widgetPickerBtn')}</span>
            </PrimaryButton>
            <SecondaryButton onClick={handleResetDefaults}>
              <RotateCcw className="w-4 h-4" />
              <span>{t('widgetResetDefaultBtn')}</span>
            </SecondaryButton>
          </div>
        </DesignCard>
      ) : (
        <div className="space-y-3.5">
          {widgets.map((instance, idx) => (
            <div key={instance.id} className="space-y-1.5">
              {/* Resize, Reorder & Remove Bar (Visible when Edit Mode is On) */}
              {editMode && (
                <div className="px-3 py-2 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold truncate max-w-[140px]">
                    {getWidgetLabel(instance.type)}
                  </span>

                  {/* 3 Size Chips: Compact / Medium / Large */}
                  <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-xl">
                    {(
                      [
                        { id: 'compact', label: t('widgetSizeCompact') },
                        { id: 'medium', label: t('widgetSizeMedium') },
                        { id: 'large', label: t('widgetSizeLarge') },
                      ] as const
                    ).map((sz) => (
                      <button
                        key={sz.id}
                        type="button"
                        onClick={() =>
                          handleUpdateWidget(instance.id, { size: sz.id })
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-extrabold transition ${
                          instance.size === sz.id
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {sz.label}
                      </button>
                    ))}
                  </div>

                  {/* Move Up / Down / Delete */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveWidget(idx, -1)}
                      disabled={idx === 0}
                      className="w-7 h-7 rounded-lg bg-white/10 disabled:opacity-30 flex items-center justify-center"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveWidget(idx, 1)}
                      disabled={idx === widgets.length - 1}
                      className="w-7 h-7 rounded-lg bg-white/10 disabled:opacity-30 flex items-center justify-center"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveWidget(instance.id)}
                      className="w-7 h-7 rounded-lg bg-rose-500/25 text-rose-300 hover:bg-rose-500 hover:text-white flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Render Individual Independent Widget Card */}
              {instance.type === 'month-calendar' && (
                <MonthCalendarWidgetCard
                  instance={instance}
                  todayISO={todayISO}
                  onUpdateInstance={(partial) =>
                    handleUpdateWidget(instance.id, partial)
                  }
                />
              )}

              {instance.type === 'today-habits' && (
                <TodayHabitsWidgetCard
                  instance={instance}
                  todayISO={todayISO}
                  onUpdateInstance={(partial) =>
                    handleUpdateWidget(instance.id, partial)
                  }
                />
              )}

              {instance.type === 'month-goals' && (
                <MonthGoalsWidgetCard
                  instance={instance}
                  todayISO={todayISO}
                  onUpdateInstance={(partial) =>
                    handleUpdateWidget(instance.id, partial)
                  }
                />
              )}

              {instance.type === 'week-goals' && (
                <WeekGoalsWidgetCard
                  instance={instance}
                  todayISO={todayISO}
                  onUpdateInstance={(partial) =>
                    handleUpdateWidget(instance.id, partial)
                  }
                />
              )}

              {instance.type === 'combined-month-goals' && (
                <CombinedMonthGoalsWidgetCard
                  instance={instance}
                  todayISO={todayISO}
                  onUpdateInstance={(partial) =>
                    handleUpdateWidget(instance.id, partial)
                  }
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Bottom Controls: 5th Combined Widget Toggle & Reset Default 5 Widgets */}
      <DesignCard className="space-y-2">
        <AdatySwitchRow
          label={t('fifthWidgetLabel')}
          checked={settings.enableFifthWidget}
          onChange={(val) => updateSettings({ enableFifthWidget: val })}
        />
        <button
          type="button"
          onClick={handleResetDefaults}
          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t('widgetResetDefaultBtn')}</span>
        </button>
      </DesignCard>

      {/* Widget Picker Modal (Shows all 5 widgets with preview image/diagram, name, and add button) */}
      <AnimatePresence>
        {showPickerModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
            onClick={() => setShowPickerModal(false)}
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[85vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-2xl"
            >
              <SectionHeader
                title={t('widgetPickerBtn')}
                action={
                  <button
                    type="button"
                    onClick={() => setShowPickerModal(false)}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                }
              />

              <div className="space-y-2.5">
                {catalogItems.map((item) => {
                  const Icon = item.icon;
                  const activeCount = widgets.filter(
                    (w) => w.type === item.type
                  ).length;

                  return (
                    <div
                      key={item.type}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h3 className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                                {item.title}
                              </h3>
                              {activeCount > 0 && (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                  {isAr
                                    ? `مضاف (${formatDigits(
                                        activeCount,
                                        settings.language,
                                        settings.numberStyle
                                      )})`
                                    : `Aktiv (${formatDigits(
                                        activeCount,
                                        settings.language,
                                        settings.numberStyle
                                      )})`}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Mini Visual Preview Strip + Add Instance Button */}
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
                        <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                          {isAr ? item.previewBadgeAr : item.previewBadgeDe}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleAddWidgetFromPicker(
                              item.type,
                              item.defaultSize
                            )
                          }
                          className="min-h-[34px] px-3 py-1 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-extrabold flex items-center gap-1 active:scale-95 transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isAr ? 'إضافة' : 'Hinzufügen'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
