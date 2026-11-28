import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  File,
  FileAudio,
  FileImage,
  FilePlus,
  FileText,
  FileVideo,
  FolderPlus,
  Share2,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../core/AppContext';
import {
  DesignCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from '../../core/DesignSystem';
import {
  detectAttachmentType,
  formatFileSize,
  readFileAsDataUrl,
} from '../../core/calendarUtils';
import { formatDigits } from '../../core/dateUtils';
import { Attachment, Note, NoteBlock } from '../../data/models';

type ShareDestination =
  | 'newNote'
  | 'existingNote'
  | 'dayFiles'
  | 'newGoal';

interface DraftFileItem {
  id: string;
  name: string;
  mimeType: string;
  type: Attachment['type'];
  sizeBytes: number;
  dataUrl: string;
}

export const ShareIntakeScreen: React.FC = () => {
  const {
    settings,
    notes,
    attachments,
    selectedDate,
    incomingSharedText,
    clearIncomingSharedText,
    goBack,
    openDayScreen,
    openNoteEditor,
    openGoalEditor,
    saveNote,
    saveAttachments,
    quickAddGoal,
    showToast,
    t,
  } = useApp();

  const isAr = settings.language === 'ar';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sharedText, setSharedText] = useState<string>(
    incomingSharedText || ''
  );
  const [pickedFiles, setPickedFiles] = useState<DraftFileItem[]>([]);
  const [destination, setDestination] =
    useState<ShareDestination>('dayFiles');
  const [targetDate, setTargetDate] = useState<string>(selectedDate);
  const [targetNoteId, setTargetNoteId] = useState<string>(
    () => notes.find((n) => !n.archived)?.id || ''
  );
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(false);

  useEffect(() => {
    if (incomingSharedText) {
      setSharedText(incomingSharedText);
    }
  }, [incomingSharedText]);

  const activeNotes = useMemo(
    () => notes.filter((n) => !n.archived),
    [notes]
  );

  const hasHugeFile = useMemo(
    () => pickedFiles.some((f) => f.sizeBytes > 5 * 1024 * 1024),
    [pickedFiles]
  );

  const hasDuplicateOnDate = useMemo(() => {
    const existingNames = new Set(
      attachments
        .filter((a) => a.date === targetDate)
        .map((a) => a.name.toLowerCase())
    );
    return pickedFiles.some((f) => existingNames.has(f.name.toLowerCase()));
  }, [attachments, targetDate, pickedFiles]);

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setIsLoadingFiles(true);
    const loaded: DraftFileItem[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      try {
        const dataUrl = await readFileAsDataUrl(f);
        loaded.push({
          id: `draft_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          name: f.name || `file_${i + 1}`,
          mimeType: f.type || 'application/octet-stream',
          type: detectAttachmentType(f.type, f.name),
          sizeBytes: f.size || 0,
          dataUrl,
        });
      } catch {
        // If file read fails (e.g. removed before copying), skip gracefully
      }
    }

    setPickedFiles((prev) => [...prev, ...loaded]);
    setIsLoadingFiles(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (id: string) => {
    setPickedFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const handleSaveToDestination = async () => {
    const trimmedText = sharedText.trim();
    if (!trimmedText && pickedFiles.length === 0) {
      showToast(t('shareEmptyErrorToast'));
      return;
    }

    const nowISO = new Date().toISOString();

    // Always save any binary files into Day Files for targetDate so they are preserved locally
    const savedAttachmentItems: Attachment[] = pickedFiles.map((f, idx) => ({
      id: `att_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      date: targetDate,
      type: f.type,
      name: f.name,
      mimeType: f.mimeType,
      dataUrl: f.dataUrl,
      sizeBytes: f.sizeBytes,
      createdAt: nowISO,
    }));

    // If user chose 'dayFiles' and also pasted text/link, save the text as a text attachment too
    if (destination === 'dayFiles' && trimmedText) {
      const encodedText = `data:text/plain;charset=utf-8,${encodeURIComponent(
        trimmedText
      )}`;
      const firstLine = trimmedText.split('\n')[0].slice(0, 32).trim();
      savedAttachmentItems.push({
        id: `att_txt_${Date.now()}`,
        date: targetDate,
        type: 'text',
        name: `${firstLine || 'shared_text'}.txt`,
        mimeType: 'text/plain',
        dataUrl: encodedText,
        sizeBytes: new Blob([trimmedText]).size,
        createdAt: nowISO,
      });
    }

    if (savedAttachmentItems.length > 0) {
      await saveAttachments(savedAttachmentItems);
    }

    if (destination === 'newNote') {
      const lines = trimmedText
        ? trimmedText.split('\n').filter((l) => l.trim().length > 0)
        : [];
      const blocks: NoteBlock[] = lines.map((line, i) => ({
        id: `blk_${Date.now()}_${i}`,
        type: 'paragraph',
        text: line,
        indent: 0,
      }));
      for (const f of pickedFiles) {
        blocks.push({
          id: `blk_file_${Date.now()}_${f.id}`,
          type: 'bullet',
          text: `📎 ${f.name} (${formatFileSize(
            f.sizeBytes,
            settings.language,
            settings.numberStyle
          )})`,
          indent: 0,
        });
      }
      if (blocks.length === 0) {
        blocks.push({
          id: `blk_${Date.now()}_0`,
          type: 'paragraph',
          text: '',
          indent: 0,
        });
      }

      const newNote: Note = {
        id: `note_${Date.now()}`,
        date: targetDate,
        title:
          lines[0]?.slice(0, 45) ||
          pickedFiles[0]?.name ||
          (isAr ? 'ملاحظة مشتركة' : 'Geteilte Notiz'),
        blocks,
        color: 'default',
        pinned: false,
        archived: false,
        createdAt: nowISO,
        updatedAt: nowISO,
      };
      await saveNote(newNote);
      clearIncomingSharedText();
      showToast(t('shareSavedSuccessToast'));
      openNoteEditor(newNote.id);
      return;
    }

    if (destination === 'existingNote') {
      const existing =
        activeNotes.find((n) => n.id === targetNoteId) || activeNotes[0];
      if (existing) {
        const addedBlocks: NoteBlock[] = [];
        if (trimmedText) {
          trimmedText
            .split('\n')
            .filter(Boolean)
            .forEach((line, idx) => {
              addedBlocks.push({
                id: `blk_${Date.now()}_${idx}`,
                type: 'paragraph',
                text: line,
                indent: 0,
              });
            });
        }
        pickedFiles.forEach((f, idx) => {
          addedBlocks.push({
            id: `blk_att_${Date.now()}_${idx}`,
            type: 'bullet',
            text: `📎 ${f.name}`,
            indent: 0,
          });
        });

        const updatedNote: Note = {
          ...existing,
          blocks: [...existing.blocks, ...addedBlocks],
          updatedAt: nowISO,
        };
        await saveNote(updatedNote);
        clearIncomingSharedText();
        showToast(t('shareSavedSuccessToast'));
        openNoteEditor(updatedNote.id);
        return;
      }
    }

    if (destination === 'newGoal') {
      const goalTitle =
        trimmedText.split('\n')[0]?.trim() ||
        pickedFiles[0]?.name ||
        (isAr ? 'هدف جديد' : 'Neues Ziel');
      const created = await quickAddGoal(goalTitle, 'day', targetDate);
      clearIncomingSharedText();
      showToast(t('shareSavedSuccessToast'));
      openGoalEditor(created.id);
      return;
    }

    // Default: dayFiles destination
    clearIncomingSharedText();
    showToast(t('shareSavedSuccessToast'));
    openDayScreen(targetDate);
  };

  const getFileIcon = (type: Attachment['type']) => {
    if (type === 'image') return <FileImage className="w-4 h-4 text-emerald-500" />;
    if (type === 'audio') return <FileAudio className="w-4 h-4 text-amber-500" />;
    if (type === 'video') return <FileVideo className="w-4 h-4 text-violet-500" />;
    if (type === 'pdf' || type === 'text')
      return <FileText className="w-4 h-4 text-rose-500" />;
    return <File className="w-4 h-4 text-sky-500" />;
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <DesignCard className="p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goBack}
            className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition"
          >
            {isAr ? (
              <ArrowRight className="w-4 h-4" />
            ) : (
              <ArrowLeft className="w-4 h-4" />
            )}
            <span>{t('backBtn')}</span>
          </button>

          <div className="flex items-center gap-1.5 text-amber-500">
            <Share2 className="w-4 h-4" />
            <span className="text-xs font-extrabold">
              {t('screenShareIntake')}
            </span>
          </div>
        </div>

        <div className="pt-1">
          <h1 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
            {t('shareIntakeHeader')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
            {t('shareIntakeSub')}
          </p>
        </div>
      </DesignCard>

      {/* Text / Link Input */}
      <DesignCard className="space-y-2">
        <SectionHeader title={t('shareTextLabel')} />
        <textarea
          dir="auto"
          rows={3}
          value={sharedText}
          onChange={(e) => setSharedText(e.target.value)}
          placeholder={t('shareTextPlaceholder')}
          className="w-full rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
        />
      </DesignCard>

      {/* Multi-File Picker */}
      <DesignCard className="space-y-2.5">
        <SectionHeader
          title={`${t('shareFilesLabel')} (${formatDigits(
            pickedFiles.length,
            settings.language,
            settings.numberStyle
          )})`}
        />

        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFilesSelected}
          className="hidden"
        />

        <SecondaryButton
          onClick={() => {
            if (!isLoadingFiles) fileInputRef.current?.click();
          }}
          className="w-full"
        >
          <Upload className="w-4 h-4 text-amber-500" />
          <span>{t('sharePickFilesBtn')}</span>
        </SecondaryButton>

        {hasHugeFile && (
          <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <span>{t('shareHugeFileWarn')}</span>
          </div>
        )}

        {hasDuplicateOnDate && (
          <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-800 dark:text-sky-300 text-xs font-bold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-sky-500" />
            <span>{t('shareDuplicateWarn')}</span>
          </div>
        )}

        {pickedFiles.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {pickedFiles.map((f) => (
              <div
                key={f.id}
                className="min-h-[48px] px-3 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {f.type === 'image' && f.dataUrl ? (
                    <div className="w-9 h-9 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-600 bg-[repeating-conic-gradient(#cbd5e1_0%_25%,#f8fafc_0%_50%)] bg-[length:8px_8px] shrink-0">
                      <img
                        src={f.dataUrl}
                        alt={f.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center shrink-0">
                      {getFileIcon(f.type)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      dir="auto"
                      className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate"
                    >
                      {f.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {f.type.toUpperCase()} ·{' '}
                      {formatFileSize(
                        f.sizeBytes,
                        settings.language,
                        settings.numberStyle
                      )}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveFile(f.id)}
                  className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-500 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </DesignCard>

      {/* Destination Chooser: (a) new note, (b) existing note, (c) day files, (d) new goal */}
      <DesignCard className="space-y-3">
        <SectionHeader title={t('shareDestLabel')} />

        <div className="grid grid-cols-1 gap-2">
          {(
            [
              {
                id: 'dayFiles',
                label: t('shareDestDayFiles'),
                icon: FolderPlus,
              },
              {
                id: 'newNote',
                label: t('shareDestNewNote'),
                icon: FilePlus,
              },
              ...(activeNotes.length > 0
                ? [
                    {
                      id: 'existingNote' as const,
                      label: t('shareDestExistingNote'),
                      icon: FileText,
                    },
                  ]
                : []),
              {
                id: 'newGoal',
                label: t('shareDestNewGoal'),
                icon: Target,
              },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const selected = destination === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDestination(opt.id)}
                className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 text-start transition ${
                  selected
                    ? 'bg-amber-500/15 border-amber-500 text-slate-900 dark:text-slate-100 font-extrabold'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      selected ? 'text-amber-500' : 'text-slate-400'
                    }`}
                  />
                  <span className="text-xs truncate">{opt.label}</span>
                </div>
                {selected && (
                  <Check className="w-4 h-4 text-amber-500 shrink-0 stroke-[3]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Date Picker for Day Files / New Note / New Goal */}
        <div className="pt-1 space-y-1.5">
          <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('shareSelectDateLabel')}</span>
          </label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value || selectedDate)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold"
          />
        </div>

        {/* Existing Note Selector if destination === 'existingNote' */}
        {destination === 'existingNote' && activeNotes.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
              {t('shareSelectNoteLabel')}
            </label>
            <select
              value={targetNoteId}
              onChange={(e) => setTargetNoteId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold"
            >
              {activeNotes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title || t('noteTitlePlaceholder')}
                </option>
              ))}
            </select>
          </div>
        )}

        <PrimaryButton onClick={handleSaveToDestination} className="w-full">
          <Check className="w-4 h-4" />
          <span>{t('shareSaveBtn')}</span>
        </PrimaryButton>
      </DesignCard>
    </div>
  );
};
