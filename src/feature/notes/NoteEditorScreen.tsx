import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bold,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  GripVertical,
  Heading,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  MoreVertical,
  Palette,
  Pin,
  Redo2,
  Target,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  getKeepColorStyle,
  isNoteBlank,
  KEEP_CARD_COLORS,
  noteToPlainText,
} from '../../core/goalNoteUtils';
import { formatDigits } from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';
import { Note, NoteBlock } from '../../data/models';

export const NoteEditorScreen: React.FC = () => {
  const {
    settings,
    notes,
    selectedDate,
    editingNoteId,
    defaultNoteDate,
    saveNote,
    deleteNoteWithUndo,
    quickAddGoal,
    goBack,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const motionCfg = getMotionConfig(settings.motionTier);

  const existingNote = useMemo(
    () => notes.find((n) => n.id === editingNoteId) || null,
    [notes, editingNoteId]
  );

  const noteIdRef = useRef<string>(
    existingNote?.id ||
      `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  );
  const createdAtRef = useRef<string>(
    existingNote?.createdAt || new Date().toISOString()
  );

  const [title, setTitle] = useState<string>(existingNote?.title || '');
  const [date, setDate] = useState<string | undefined>(
    existingNote ? existingNote.date : defaultNoteDate
  );
  const [color, setColor] = useState<string>(
    existingNote?.color || 'default'
  );
  const [pinned, setPinned] = useState<boolean>(existingNote?.pinned || false);
  const [archived, setArchived] = useState<boolean>(
    existingNote?.archived || false
  );
  const [blocks, setBlocks] = useState<NoteBlock[]>(() => {
    if (existingNote && existingNote.blocks.length > 0) {
      return existingNote.blocks;
    }
    return [
      {
        id: `nblk_${Date.now()}_0`,
        type: 'paragraph',
        text: '',
        indent: 0,
      },
    ];
  });

  const [activeBlockId, setActiveBlockId] = useState<string | null>(
    blocks[0]?.id || null
  );
  const [showColorPalette, setShowColorPalette] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Undo / Redo snapshot history
  const [history, setHistory] = useState<
    { title: string; blocks: NoteBlock[] }[]
  >([{ title: existingNote?.title || '', blocks }]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);

  const pushSnapshot = (nextTitle: string, nextBlocks: NoteBlock[]) => {
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIdx + 1).slice(-25);
      return [...sliced, { title: nextTitle, blocks: nextBlocks }];
    });
    setHistoryIdx((prev) => Math.min(25, prev + 1));
  };

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    const prevSnap = history[historyIdx - 1];
    if (prevSnap) {
      setTitle(prevSnap.title);
      setBlocks(prevSnap.blocks);
      setHistoryIdx(historyIdx - 1);
    }
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    const nextSnap = history[historyIdx + 1];
    if (nextSnap) {
      setTitle(nextSnap.title);
      setBlocks(nextSnap.blocks);
      setHistoryIdx(historyIdx + 1);
    }
  };

  // Automatic save while typing (survives interruptions)
  useEffect(() => {
    const blank = isNoteBlank(title, blocks);
    if (blank) return;

    const timer = window.setTimeout(() => {
      const noteObj: Note = {
        id: noteIdRef.current,
        date,
        title,
        blocks,
        color,
        pinned,
        archived,
        createdAt: createdAtRef.current,
        updatedAt: new Date().toISOString(),
      };
      saveNote(noteObj);
    }, 320);

    return () => window.clearTimeout(timer);
  }, [title, date, blocks, color, pinned, archived, saveNote]);

  const handleExit = async () => {
    const blank = isNoteBlank(title, blocks);
    if (blank) {
      // Auto-remove empty notes
      await deleteNoteWithUndo(noteIdRef.current, true);
      goBack();
      return;
    }

    const noteObj: Note = {
      id: noteIdRef.current,
      date,
      title,
      blocks,
      color,
      pinned,
      archived,
      createdAt: createdAtRef.current,
      updatedAt: new Date().toISOString(),
    };
    await saveNote(noteObj);
    goBack();
  };

  const addBlock = (
    type: NoteBlock['type'],
    afterBlockId?: string
  ) => {
    const newBlk: NoteBlock = {
      id: `nblk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      text: '',
      done: type === 'checkbox' ? false : undefined,
      indent: 0,
    };

    setBlocks((prev) => {
      if (!afterBlockId) {
        const next = [...prev, newBlk];
        pushSnapshot(title, next);
        return next;
      }
      const idx = prev.findIndex((b) => b.id === afterBlockId);
      if (idx < 0) {
        const next = [...prev, newBlk];
        pushSnapshot(title, next);
        return next;
      }
      const copy = [...prev];
      copy.splice(idx + 1, 0, newBlk);
      pushSnapshot(title, copy);
      return copy;
    });
    setActiveBlockId(newBlk.id);
  };

  const updateBlock = (id: string, partial: Partial<NoteBlock>) => {
    setBlocks((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, ...partial } : b));
      return next;
    });
  };

  const cycleBlockType = (id: string) => {
    setBlocks((prev) => {
      const next = prev.map((b) => {
        if (b.id !== id) return b;
        const nextType: NoteBlock['type'] =
          b.type === 'paragraph'
            ? 'bullet'
            : b.type === 'bullet'
            ? 'checkbox'
            : 'paragraph';
        return {
          ...b,
          type: nextType,
          done: nextType === 'checkbox' ? Boolean(b.done) : undefined,
        };
      });
      pushSnapshot(title, next);
      return next;
    });
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= blocks.length) return;
    const copy = [...blocks];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    setBlocks(copy);
    pushSnapshot(title, copy);
  };

  const deleteBlock = (id: string) => {
    setBlocks((prev) => {
      const filtered = prev.filter((b) => b.id !== id);
      if (filtered.length === 0) {
        const fallback: NoteBlock = {
          id: `nblk_${Date.now()}`,
          type: 'paragraph',
          text: '',
          indent: 0,
        };
        pushSnapshot(title, [fallback]);
        return [fallback];
      }
      pushSnapshot(title, filtered);
      return filtered;
    });
  };

  const toggleActiveFormatting = (prop: 'bold' | 'italic' | 'heading') => {
    const targetId = activeBlockId || blocks[0]?.id;
    if (!targetId) return;
    setBlocks((prev) => {
      const next = prev.map((b) =>
        b.id === targetId ? { ...b, [prop]: !b[prop] } : b
      );
      pushSnapshot(title, next);
      return next;
    });
  };

  const handleConvertBlockToGoal = async (blk: NoteBlock) => {
    const text = blk.text.trim();
    if (!text) return;
    await quickAddGoal(text, 'day', date || selectedDate);
    showToast(t('noteLineConvertedToast'));
  };

  const handleCopyPlainText = async () => {
    const plain = noteToPlainText({
      id: noteIdRef.current,
      date,
      title,
      blocks,
      color,
      pinned,
      archived,
      createdAt: createdAtRef.current,
      updatedAt: new Date().toISOString(),
    });
    try {
      await navigator.clipboard.writeText(plain);
      showToast(t('noteCopiedToast'));
    } catch {
      showToast(t('noteCopiedToast'));
    }
    setShowMoreMenu(false);
  };

  const colorStyle = getKeepColorStyle(color);
  const activeBlock = blocks.find((b) => b.id === activeBlockId);

  return (
    <div
      className={`rounded-3xl border ${colorStyle.bgClass} ${colorStyle.borderClass} p-4 shadow-sm space-y-4 min-h-[480px] flex flex-col justify-between transition-colors`}
    >
      <div className="space-y-3.5">
        {/* Top Bar: Back + Undo/Redo + Pin + Archive */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExit}
              className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-800 dark:text-slate-100 hover:bg-amber-500/20 active:scale-95 transition"
              aria-label={t('backBtn')}
            >
              {isAr ? (
                <ArrowRight className="w-5 h-5" />
              ) : (
                <ArrowLeft className="w-5 h-5" />
              )}
            </button>

            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 px-1">
              {t('noteAutoSavedBadge')}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={historyIdx <= 0}
              onClick={handleUndo}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 disabled:opacity-30 flex items-center justify-center text-slate-700 dark:text-slate-200"
              aria-label="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={historyIdx >= history.length - 1}
              onClick={handleRedo}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 disabled:opacity-30 flex items-center justify-center text-slate-700 dark:text-slate-200"
              aria-label="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setPinned(!pinned)}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                pinned
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              aria-label="Pin"
            >
              <Pin className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setArchived(!archived)}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                archived
                  ? 'bg-amber-500/20 text-amber-500'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              aria-label="Archive"
            >
              {archived ? (
                <ArchiveRestore className="w-4 h-4" />
              ) : (
                <Archive className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Attached Day Picker Row (Day-attached or Free note) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-2xl bg-slate-100/80 dark:bg-slate-800/70">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {t('noteAttachedDateLabel')}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {date ? (
              <>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value || undefined)}
                  className="min-h-[36px] px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setDate(undefined)}
                  className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{t('noteMakeFreeBtn')}</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t('noteFreeNoDate')}
                </span>
                <button
                  type="button"
                  onClick={() => setDate(selectedDate)}
                  className="min-h-[36px] px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-bold"
                >
                  {t('noteAttachToTodayBtn')} (
                  {formatDigits(
                    selectedDate,
                    settings.language,
                    settings.numberStyle
                  )}
                  )
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Note Title */}
        <input
          type="text"
          dir="auto"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            pushSnapshot(e.target.value, blocks);
          }}
          placeholder={t('noteTitlePlaceholder')}
          className="w-full bg-transparent text-lg font-extrabold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none px-1"
        />

        {/* Mixed Blocks Body: Paragraph | Bullet | Checkbox with drag handle & 1-level indent */}
        <div className="space-y-1">
          {blocks.map((blk, idx) => {
            const textClasses = [
              blk.heading ? 'text-base font-extrabold' : 'text-sm',
              blk.bold ? 'font-extrabold' : 'font-medium',
              blk.italic ? 'italic' : '',
              blk.type === 'checkbox' && blk.done
                ? 'line-through text-slate-400 dark:text-slate-500'
                : 'text-slate-900 dark:text-slate-100',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <motion.div
                key={blk.id}
                layout={motionCfg.tier !== 'off'}
                animate={{
                  paddingInlineStart: blk.indent === 1 ? 22 : 0,
                }}
                transition={motionCfg.springTransition}
                onClick={() => setActiveBlockId(blk.id)}
                className={`min-h-[44px] py-1 px-1 rounded-xl flex items-start gap-1.5 border transition ${
                  activeBlockId === blk.id
                    ? 'border-amber-500/40 bg-amber-500/5'
                    : 'border-transparent hover:bg-slate-100/50 dark:hover:bg-slate-800/40'
                }`}
              >
                {/* 6-dot handle + Up/Down + Type Switcher button */}
                <div className="flex items-center gap-0.5 pt-1.5 shrink-0 text-slate-400">
                  <GripVertical className="w-3.5 h-3.5" />
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveBlock(idx, -1)}
                      className="w-4 h-3.5 flex items-center justify-center disabled:opacity-25 hover:text-amber-500"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === blocks.length - 1}
                      onClick={() => moveBlock(idx, 1)}
                      className="w-4 h-3.5 flex items-center justify-center disabled:opacity-25 hover:text-amber-500"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Block Prefix: Bullet dot, Square Checkbox, or Paragraph Type toggle */}
                <div className="pt-1.5 shrink-0 flex items-center gap-1">
                  {blk.type === 'checkbox' ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateBlock(blk.id, { done: !blk.done })
                      }
                      className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition ${
                        blk.done
                          ? 'bg-slate-900 dark:bg-amber-500 border-slate-900 dark:border-amber-500 text-white dark:text-slate-950'
                          : 'border-slate-400 dark:border-slate-500 bg-transparent hover:border-amber-500'
                      }`}
                    >
                      {blk.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </button>
                  ) : blk.type === 'bullet' ? (
                    <button
                      type="button"
                      onClick={() => cycleBlockType(blk.id)}
                      className="w-5 h-5 flex items-center justify-center text-amber-500 font-extrabold text-base"
                      title="Switch block type"
                    >
                      •
                    </button>
                  ) : null}
                </div>

                {/* Auto-direction Textarea / Input for block content */}
                <div className="flex-1 min-w-0">
                  {blk.type === 'paragraph' ? (
                    <textarea
                      dir="auto"
                      rows={Math.max(
                        1,
                        Math.min(6, blk.text.split('\n').length)
                      )}
                      value={blk.text}
                      onFocus={() => setActiveBlockId(blk.id)}
                      onChange={(e) =>
                        updateBlock(blk.id, { text: e.target.value })
                      }
                      placeholder={t('noteBlockParagraphPlaceholder')}
                      className={`w-full bg-transparent py-1 px-1 focus:outline-none resize-none leading-relaxed ${textClasses}`}
                    />
                  ) : (
                    <input
                      type="text"
                      dir="auto"
                      value={blk.text}
                      onFocus={() => setActiveBlockId(blk.id)}
                      onChange={(e) =>
                        updateBlock(blk.id, { text: e.target.value })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addBlock(blk.type, blk.id);
                        }
                      }}
                      placeholder={
                        blk.type === 'bullet'
                          ? t('noteBlockBulletPlaceholder')
                          : t('noteBlockCheckboxPlaceholder')
                      }
                      className={`w-full bg-transparent py-1 px-1 focus:outline-none ${textClasses}`}
                    />
                  )}
                </div>

                {/* Block Quick Controls: Switch Type, Indent (0|1), Convert Checkbox to Goal, Delete */}
                <div className="flex items-center gap-0.5 pt-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => cycleBlockType(blk.id)}
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-amber-500 flex items-center justify-center"
                    title="Paragraph / Bullet / Checkbox"
                  >
                    {blk.type === 'paragraph' ? (
                      <Type className="w-3.5 h-3.5" />
                    ) : blk.type === 'bullet' ? (
                      <List className="w-3.5 h-3.5" />
                    ) : (
                      <CheckSquare className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateBlock(blk.id, {
                        indent: blk.indent === 0 ? 1 : 0,
                      })
                    }
                    className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                      blk.indent === 1
                        ? 'text-amber-500 bg-amber-500/15'
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                    title={
                      blk.indent === 1
                        ? t('goalOutdentBtn')
                        : t('goalIndentBtn')
                    }
                  >
                    {blk.indent === 1 ? (
                      isAr ? (
                        <IndentIncrease className="w-3.5 h-3.5" />
                      ) : (
                        <IndentDecrease className="w-3.5 h-3.5" />
                      )
                    ) : isAr ? (
                      <IndentDecrease className="w-3.5 h-3.5" />
                    ) : (
                      <IndentIncrease className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {blk.type === 'checkbox' && blk.text.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleConvertBlockToGoal(blk)}
                      className="w-7 h-7 rounded-lg text-amber-500 hover:bg-amber-500/15 flex items-center justify-center"
                      title={t('noteConvertLineToGoalBtn')}
                    >
                      <Target className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => deleteBlock(blk.id)}
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 flex items-center justify-center"
                    aria-label={t('deleteBtn')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Quick Add Block Row: + Paragraph | + Bullet | + Checkbox */}
        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => addBlock('paragraph')}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition"
          >
            <Type className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('noteAddParagraphBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => addBlock('bullet')}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition"
          >
            <List className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('noteAddBulletBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => addBlock('checkbox')}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-amber-500/15 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition"
          >
            <CheckSquare className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('noteAddCheckboxBtn')}</span>
          </button>
        </div>
      </div>

      {/* Bottom Formatting & Action Toolbar */}
      <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-3">
        {showColorPalette && (
          <div className="flex items-center justify-between gap-2 p-2 rounded-2xl bg-slate-100 dark:bg-slate-800">
            {KEEP_CARD_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setColor(c.id)}
                className={`w-9 h-9 rounded-full ${c.swatchClass} border-2 flex items-center justify-center transition ${
                  color === c.id
                    ? 'border-slate-900 dark:border-white scale-110'
                    : 'border-transparent'
                }`}
              >
                {color === c.id && <Check className="w-4 h-4 text-white" />}
              </button>
            ))}
          </div>
        )}

        {showMoreMenu && (
          <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 space-y-1.5">
            <button
              type="button"
              onClick={handleCopyPlainText}
              className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white dark:hover:bg-slate-700 flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              <Copy className="w-4 h-4 text-amber-500" />
              <span>{t('noteCopiedToast')}</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                await deleteNoteWithUndo(noteIdRef.current, false);
                goBack();
              }}
              className="w-full min-h-[42px] px-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center gap-2.5 text-xs font-bold"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t('deleteBtn')}</span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {/* Bold */}
            <button
              type="button"
              onClick={() => toggleActiveFormatting('bold')}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                activeBlock?.bold
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="Bold"
            >
              <Bold className="w-4 h-4" />
            </button>

            {/* Italic */}
            <button
              type="button"
              onClick={() => toggleActiveFormatting('italic')}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                activeBlock?.italic
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="Italic"
            >
              <Italic className="w-4 h-4" />
            </button>

            {/* Heading */}
            <button
              type="button"
              onClick={() => toggleActiveFormatting('heading')}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                activeBlock?.heading
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="Heading"
            >
              <Heading className="w-4 h-4" />
            </button>

            {/* Color Palette */}
            <button
              type="button"
              onClick={() => {
                setShowColorPalette(!showColorPalette);
                setShowMoreMenu(false);
              }}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                showColorPalette
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="Color"
            >
              <Palette className="w-4 h-4" />
            </button>

            {/* More Menu */}
            <button
              type="button"
              onClick={() => {
                setShowMoreMenu(!showMoreMenu);
                setShowColorPalette(false);
              }}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                showMoreMenu
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
              title="More"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleExit}
            className="min-h-[42px] px-4 py-1.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 active:scale-95 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{t('saveBtn')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
