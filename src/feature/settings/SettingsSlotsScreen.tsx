import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
  SectionHeader,
} from '../../core/DesignSystem';

export const SettingsSlotsScreen: React.FC = () => {
  const {
    settings,
    slots,
    updateSlots,
    addSlot,
    deleteSlot,
    showToast,
    t,
  } = useApp();
  const isAr = settings.language === 'ar';

  const [newNameAr, setNewNameAr] = useState('');
  const [newNameDe, setNewNameDe] = useState('');
  const [newTime, setNewTime] = useState('16:00');

  const handleSlotFieldChange = (
    id: string,
    field: 'nameAr' | 'nameDe' | 'time',
    val: string
  ) => {
    const updated = slots.map((s) =>
      s.id === id ? { ...s, [field]: val } : s
    );
    updateSlots(updated);
  };

  const handleMoveSlot = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= slots.length) return;
    const copy = [...slots];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    updateSlots(copy);
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    const ar = newNameAr.trim() || (isAr ? 'فترة إضافية' : 'Extra Abschnitt');
    const de = newNameDe.trim() || (isAr ? 'Extra Abschnitt' : ar);
    await addSlot(ar, de, newTime);
    setNewNameAr('');
    setNewNameDe('');
    showToast(t('savedToast'));
  };

  const handleDeleteSlot = async (id: string) => {
    if (slots.length <= 1) {
      showToast(t('cannotDeleteLastSlot'));
      return;
    }
    const ok = await deleteSlot(id);
    if (ok) {
      showToast(t('reassignSlotPrompt'));
    }
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenSettingsSlots')}
        subtitle={t('smallPhoneVerified')}
      />

      {/* Block 1: Existing Ordered Slots (Rename, Time, Reorder, Delete) */}
      <DesignCard className="space-y-3">
        <SectionHeader
          title={
            isAr
              ? 'فترات اليوم الحالية (قابلة للتعديل والترتيب)'
              : 'Aktuelle Tagesabschnitte (bearbeitbar & sortierbar)'
          }
          subtitle={t('reassignSlotPrompt')}
        />

        <div className="space-y-3">
          {slots.map((slot, idx) => (
            <div
              key={slot.id}
              className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                  <input
                    type="time"
                    value={slot.time}
                    onChange={(e) =>
                      handleSlotFieldChange(slot.id, 'time', e.target.value)
                    }
                    className="min-h-[40px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveSlot(idx, -1)}
                    className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-30 flex items-center justify-center"
                    aria-label={t('moveUpBtn')}
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === slots.length - 1}
                    onClick={() => handleMoveSlot(idx, 1)}
                    className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-30 flex items-center justify-center"
                    aria-label={t('moveDownBtn')}
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSlot(slot.id)}
                    className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center"
                    aria-label={t('deleteSlotBtn')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={slot.nameAr}
                  onChange={(e) =>
                    handleSlotFieldChange(slot.id, 'nameAr', e.target.value)
                  }
                  placeholder={t('slotNameArLabel')}
                  className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                />
                <input
                  type="text"
                  value={slot.nameDe}
                  onChange={(e) =>
                    handleSlotFieldChange(slot.id, 'nameDe', e.target.value)
                  }
                  placeholder={t('slotNameDeLabel')}
                  className="min-h-[42px] px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                />
              </div>
            </div>
          ))}
        </div>
      </DesignCard>

      {/* Block 2: Add New Slot */}
      <DesignCard>
        <SectionHeader title={t('addSlotBtn')} />
        <form onSubmit={handleAddSlot} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={newNameAr}
              onChange={(e) => setNewNameAr(e.target.value)}
              placeholder={t('slotNameArLabel')}
              className="min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
            />
            <input
              type="text"
              value={newNameDe}
              onChange={(e) => setNewNameDe(e.target.value)}
              placeholder={t('slotNameDeLabel')}
              className="min-h-[46px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="min-h-[48px] px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold tabular-nums"
            />
            <PrimaryButton type="submit" className="flex-1">
              <Plus className="w-4 h-4" />
              <span>{t('addSlotBtn')}</span>
            </PrimaryButton>
          </div>
        </form>
      </DesignCard>
    </div>
  );
};
