import React, { useMemo, useState } from 'react';
import {
  Archive,
  Calendar,
  Check,
  FileText,
  LayoutGrid,
  List,
  Pin,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  ScreenTopHeader,
} from '../../core/DesignSystem';
import { formatDigits } from '../../core/dateUtils';
import { getKeepColorStyle } from '../../core/goalNoteUtils';
import { Note } from '../../data/models';
import { AnimatedMascotAvatar } from '../streak/FlameMascotComponents';

export const NotesListScreen: React.FC = () => {
  const {
    settings,
    notes,
    selectedDate,
    openNoteEditor,
    toggleNotePin,
    toggleNoteArchive,
    deleteNoteWithUndo,
    t,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filter, setFilter] = useState<
    'all' | 'pinned' | 'day' | 'free' | 'archived'
  >('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes
      .filter((n) => {
        if (filter === 'archived') {
          if (!n.archived) return false;
        } else {
          if (n.archived) return false;
        }

        if (filter === 'pinned' && !n.pinned) return false;
        if (filter === 'day' && !n.date) return false;
        if (filter === 'free' && n.date) return false;

        if (!q) return true;
        const inTitle = n.title.toLowerCase().includes(q);
        const inBlocks = n.blocks.some((b) =>
          b.text.toLowerCase().includes(q)
        );
        return inTitle || inBlocks;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [notes, searchQuery, filter]);

  const renderNoteCard = (note: Note) => {
    const colorStyle = getKeepColorStyle(note.color);
    const previewBlocks = note.blocks.slice(0, 4);

    return (
      <div
        key={note.id}
        className={`rounded-2xl border ${colorStyle.bgClass} ${colorStyle.borderClass} p-3 flex flex-col justify-between gap-2.5 transition hover:border-amber-500/50`}
      >
        <button
          type="button"
          onClick={() => openNoteEditor(note.id)}
          className="text-start space-y-1.5 min-w-0 flex-1 focus:outline-none"
        >
          <div className="flex items-center justify-between gap-2">
            {note.title ? (
              <h3
                dir="auto"
                className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate"
              >
                {note.title}
              </h3>
            ) : (
              <span className="text-xs font-semibold text-slate-400">
                {t('noteTitlePlaceholder')}
              </span>
            )}
            {note.pinned && (
              <Pin className="w-3.5 h-3.5 text-amber-500 shrink-0 rotate-45" />
            )}
          </div>

          <div className="space-y-1">
            {previewBlocks.map((b) => (
              <div
                key={b.id}
                dir="auto"
                className={`text-xs flex items-center gap-1.5 truncate ${
                  b.indent === 1 ? 'ps-3' : ''
                } ${
                  b.type === 'checkbox' && b.done
                    ? 'line-through text-slate-400 dark:text-slate-500'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {b.type === 'bullet' && (
                  <span className="text-amber-500 font-bold">•</span>
                )}
                {b.type === 'checkbox' && (
                  <span
                    className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center shrink-0 ${
                      b.done
                        ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950'
                        : 'border-slate-400'
                    }`}
                  >
                    {b.done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                )}
                <span className="truncate">{b.text}</span>
              </div>
            ))}
          </div>
        </button>

        {/* Footer metadata & quick actions */}
        <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/70 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1 min-w-0 truncate">
            <Calendar className="w-3 h-3 text-amber-500 shrink-0" />
            <span className="truncate tabular-nums">
              {note.date
                ? formatDigits(
                    note.date,
                    settings.language,
                    settings.numberStyle
                  )
                : t('noteFreeNoDate')}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleNotePin(note.id)}
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                note.pinned
                  ? 'text-amber-500 bg-amber-500/15'
                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
              aria-label="Pin"
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleNoteArchive(note.id)}
              className="w-7 h-7 rounded-lg text-slate-400 hover:text-amber-500 flex items-center justify-center"
              aria-label="Archive"
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => deleteNoteWithUndo(note.id)}
              className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center"
              aria-label={t('deleteBtn')}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <ScreenTopHeader
        title={t('screenNotesList')}
        subtitle={t('smallPhoneVerified')}
        rightSlot={
          <button
            type="button"
            onClick={() => openNoteEditor(null, selectedDate)}
            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{t('noteNewBtn')}</span>
          </button>
        }
      />

      {/* Block 1: Search Bar & Grid/List View Toggle + Filter Bar */}
      <DesignCard className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              dir="auto"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('noteSearchPlaceholder')}
              className="w-full min-h-[44px] ps-9 pe-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setViewMode(viewMode === 'grid' ? 'list' : 'grid')
            }
            className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0 active:scale-95 transition"
            title={
              viewMode === 'grid' ? t('noteViewList') : t('noteViewGrid')
            }
          >
            {viewMode === 'grid' ? (
              <List className="w-4 h-4" />
            ) : (
              <LayoutGrid className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Interactive Filter Segmented Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'all', label: t('noteFilterAll') },
              { id: 'pinned', label: t('noteFilterPinned') },
              { id: 'day', label: t('noteFilterDay') },
              { id: 'free', label: t('noteFilterFree') },
              { id: 'archived', label: t('noteFilterArchived') },
            ] as const
          ).map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </DesignCard>

      {/* Block 2: Notes Grid or List */}
      {filteredNotes.length === 0 ? (
        <DesignCard className="text-center py-7 px-4 space-y-3">
          <div className="flex justify-center">
            <AnimatedMascotAvatar
              level="ember"
              mood="sleepy"
              isFrozen={false}
              motionTier={settings.motionTier}
              size="md"
            />
          </div>
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            {t('noteEmptyTitle')}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
            {t('noteEmptySub')}
          </p>
          <PrimaryButton
            onClick={() => openNoteEditor(null, selectedDate)}
            className="mx-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{t('noteNewBtn')}</span>
          </PrimaryButton>
        </DesignCard>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
              : 'space-y-2.5'
          }
        >
          {filteredNotes.map(renderNoteCard)}
        </div>
      )}
    </div>
  );
};
