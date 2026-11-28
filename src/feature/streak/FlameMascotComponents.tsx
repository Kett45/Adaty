import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Crown,
  Droplets,
  Flame,
  Shield,
  Snowflake,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { DayEntry, Habit, Language, MotionTier, NumberStyle } from '../../data/models';
import { formatDigits } from '../../core/dateUtils';
import { getMotionConfig } from '../../core/animationSystem';
import {
  FlameLevel,
  getMascotArtForState,
  HabitStreakDetail,
  MascotMood,
  MonthlyFreezeSummary,
  STREAK_MILESTONES,
} from './streakSystem';

export const FLAME_LEVEL_META: Record<
  FlameLevel,
  {
    nameAr: string;
    nameDe: string;
    daysAr: string;
    daysDe: string;
    badgeBg: string;
    textClass: string;
    flameFill: string;
  }
> = {
  none: {
    nameAr: 'بانتظار البداية',
    nameDe: 'Bereit zum Start',
    daysAr: '٠ أيام',
    daysDe: '0 Tage',
    badgeBg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
    textClass: 'text-slate-500 dark:text-slate-400',
    flameFill: 'text-slate-400',
  },
  ember: {
    nameAr: 'جمرة دافئة',
    nameDe: 'Warme Glut',
    daysAr: '١–٢ يوم (بداية الشعلة)',
    daysDe: '1–2 Tage (Glut erwacht)',
    badgeBg: 'bg-orange-500/10 border-orange-500/30',
    textClass: 'text-orange-600 dark:text-orange-300',
    flameFill: 'text-orange-400 fill-orange-400/60',
  },
  spark: {
    nameAr: 'شرارة متحمسة',
    nameDe: 'Lebendiger Funke',
    daysAr: '٣–٦ أيام',
    daysDe: '3–6 Tage',
    badgeBg: 'bg-amber-500/15 border-amber-500/40',
    textClass: 'text-amber-600 dark:text-amber-400',
    flameFill: 'text-amber-500 fill-amber-500',
  },
  normal: {
    nameAr: 'شعلة مستمرة',
    nameDe: 'Starke Flamme',
    daysAr: '٧–١٣ يوم',
    daysDe: '7–13 Tage',
    badgeBg: 'bg-orange-500/15 border-orange-500/40',
    textClass: 'text-orange-600 dark:text-orange-400',
    flameFill: 'text-orange-500 fill-orange-500',
  },
  big: {
    nameAr: 'شعلة عملاقة',
    nameDe: 'Große Flamme',
    daysAr: '١٤–٢٩ يوم',
    daysDe: '14–29 Tage',
    badgeBg: 'bg-rose-500/15 border-rose-500/40',
    textClass: 'text-rose-600 dark:text-rose-400',
    flameFill: 'text-rose-500 fill-rose-500',
  },
  blazing: {
    nameAr: 'شعلة متوهجة',
    nameDe: 'Lodernde Flamme',
    daysAr: '٣٠–٥٩ يوم',
    daysDe: '30–59 Tage',
    badgeBg: 'bg-fuchsia-500/15 border-fuchsia-500/40',
    textClass: 'text-fuchsia-600 dark:text-fuchsia-400',
    flameFill: 'text-fuchsia-500 fill-fuchsia-500',
  },
  legendary: {
    nameAr: 'الشعلة الأسطورية المتوجة',
    nameDe: 'Legendäre Kronenflamme',
    daysAr: '+٦٠ يوم',
    daysDe: '60+ Tage',
    badgeBg:
      'bg-gradient-to-r from-amber-500/20 via-fuchsia-500/20 to-violet-500/20 border-amber-400/60',
    textClass: 'text-amber-600 dark:text-amber-300',
    flameFill: 'text-amber-400 fill-amber-400',
  },
};

export const MOOD_META: Record<
  MascotMood,
  {
    labelAr: string;
    labelDe: string;
    msgAr: string;
    msgDe: string;
    accentClass: string;
  }
> = {
  happy: {
    labelAr: 'سعيد ونشيط',
    labelDe: 'Fröhlich & Aktiv',
    msgAr: 'شعلول مبسوط بتقدمك النهاردة! كمّل بنفس الحماس.',
    msgDe: 'Funki freut sich über deinen Fortschritt heute!',
    accentClass: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  proud: {
    labelAr: 'فخور بيك',
    labelDe: 'Stolz auf dich',
    msgAr: 'سلسلتك بتكبر وبتنور! استمرارك يصنع الفرق.',
    msgDe: 'Deine Serie wächst! Deine Ausdauer zahlt sich aus.',
    accentClass: 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300',
  },
  celebrating: {
    labelAr: 'بيحتفل بإنجازك!',
    labelDe: 'Feiert deinen Erfolg!',
    msgAr: 'يوم مثالي وإنجاز رائع! الشعلة في أعلى توهج ليها.',
    msgDe: 'Perfekter Tag! Deine Flamme leuchtet heller denn je.',
    accentClass: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  worried: {
    labelAr: 'قلقان على الشعلة',
    labelDe: 'Sorgt sich um die Serie',
    msgAr: 'فاضل عادات النهاردة عشان نحافظ على الشعلة أو نستخدم درع تجميد!',
    msgDe: 'Schließe deine Gewohnheit ab oder nutze einen Frost-Schutz!',
    accentClass: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  frozen: {
    labelAr: 'درع الجليد شغّال 🧊',
    labelDe: 'Eis-Schutzschild aktiv 🧊',
    msgAr: 'درع التجميد حمى سلسلتك من الانكسار! علّم عادتك النهاردة عشان يذوب الجليد.',
    msgDe: 'Dein Frost-Schutz hat die Serie gerettet! Hake heute ab, um das Eis zu schmelzen.',
    accentClass: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  sleepy: {
    labelAr: 'جمرة هادئة',
    labelDe: 'Schlummernde Glut',
    msgAr: 'جمرة صغيرة مستنياك تبدأ ٣ أيام ورا بعض عشان تشتعل الشعلة!',
    msgDe: 'Eine kleine Glut wartet auf 3 Tage in Folge, um zur Flamme zu werden!',
    accentClass: 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300',
  },
};

/**
 * Compact Flame Badge for Habit Rows (60fps lightweight vector + state awareness).
 */
export const HabitFlameBadge: React.FC<{
  detail: HabitStreakDetail;
  language: Language;
  numberStyle: NumberStyle;
  motionTier: MotionTier;
  onClick?: (e: React.MouseEvent) => void;
}> = ({ detail, language, numberStyle, motionTier, onClick }) => {
  const isAr = language === 'ar';
  const motionCfg = getMotionConfig(motionTier);

  if (detail.level === 'none' && !detail.isFrozen) {
    return null;
  }

  // Frozen shield badge
  if (detail.isFrozen) {
    return (
      <span
        onClick={onClick}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-600 dark:text-sky-300 text-[10px] font-extrabold tabular-nums"
        title={isAr ? 'محمية بدرع التجميد' : 'Durch Frost-Schild geschützt'}
      >
        <Snowflake className="w-3 h-3 text-sky-500 shrink-0" />
        <span>
          {formatDigits(detail.streak, language, numberStyle)}
        </span>
      </span>
    );
  }

  // Melting ice today badge (transition from frozen yesterday -> active fire today!)
  if (detail.isMeltingToday) {
    return (
      <span
        onClick={onClick}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-gradient-to-r from-sky-500/20 to-amber-500/20 border border-amber-500/40 text-amber-600 dark:text-amber-300 text-[10px] font-extrabold tabular-nums"
        title={isAr ? 'ذاب الجليد وعادت الشعلة!' : 'Eis geschmolzen, Flamme zurück!'}
      >
        <Droplets className="w-2.5 h-2.5 text-sky-400 shrink-0" />
        <Flame className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
        <span>
          {formatDigits(detail.streak, language, numberStyle)}
        </span>
      </span>
    );
  }

  // Small Ember (1-2 days or restarting after broken streak)
  if (detail.level === 'ember') {
    return (
      <span
        onClick={onClick}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-600 dark:text-orange-300 text-[10px] font-bold tabular-nums"
        title={
          isAr
            ? 'جمرة صغيرة (كمّل ٣ أيام لإشعال الشعلة)'
            : 'Kleine Glut (3 Tage für volle Flamme)'
        }
      >
        <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse shrink-0" />
        <span>
          {detail.streak > 0
            ? `${formatDigits(detail.streak, language, numberStyle)}/${formatDigits(3, language, numberStyle)}`
            : isAr
            ? 'جمرة'
            : 'Glut'}
        </span>
      </span>
    );
  }

  const meta = FLAME_LEVEL_META[detail.level];

  return (
    <motion.span
      onClick={onClick}
      animate={
        motionCfg.enableIdleLoops && detail.level === 'legendary'
          ? { scale: [1, 1.05, 1] }
          : undefined
      }
      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg border ${meta.badgeBg} ${meta.textClass} text-[10px] font-extrabold tabular-nums`}
      title={isAr ? meta.nameAr : meta.nameDe}
    >
      {detail.level === 'legendary' ? (
        <Crown className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
      ) : null}
      <Flame className={`w-3 h-3 shrink-0 ${meta.flameFill}`} />
      <span>{formatDigits(detail.streak, language, numberStyle)}</span>
    </motion.span>
  );
};

/**
 * Interactive Nano Banana Mascot Avatar with Physics Spring & Theme Adaptation.
 */
export const AnimatedMascotAvatar: React.FC<{
  level: FlameLevel;
  mood: MascotMood;
  isFrozen: boolean;
  motionTier: MotionTier;
  size?: 'sm' | 'md' | 'lg';
}> = ({ level, mood, isFrozen, motionTier, size = 'md' }) => {
  const motionCfg = getMotionConfig(motionTier);
  const imgSrc = getMascotArtForState(level, mood, isFrozen);
  const [imgError, setImgError] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-11 h-11 rounded-2xl'
      : size === 'lg'
      ? 'w-20 h-20 rounded-3xl'
      : 'w-14 h-14 rounded-2xl';

  return (
    <motion.div
      animate={
        motionCfg.enableIdleLoops
          ? mood === 'celebrating'
            ? { y: [0, -4, 0], scale: [1, 1.04, 1] }
            : mood === 'worried'
            ? { rotate: [-2, 2, -2] }
            : { y: [0, -2, 0] }
          : undefined
      }
      transition={{
        duration: mood === 'worried' ? 0.9 : 2.2,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={`relative ${dims} overflow-hidden shrink-0 border-2 ${
        isFrozen || mood === 'frozen'
          ? 'border-sky-400 shadow-md shadow-sky-500/20'
          : level === 'legendary' || mood === 'celebrating'
          ? 'border-amber-400 shadow-md shadow-amber-500/25'
          : 'border-amber-500/50 shadow-sm'
      } bg-slate-900 flex items-center justify-center`}
    >
      {!imgError ? (
        <img
          src={imgSrc}
          alt="Adaty Flame Mascot"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Flame className="w-7 h-7 text-amber-400 fill-amber-400" />
      )}

      {/* Subtle mood indicator badge in corner */}
      <span
        className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] shadow-xs ${
          isFrozen || mood === 'frozen'
            ? 'bg-sky-500 text-white'
            : mood === 'celebrating'
            ? 'bg-emerald-500 text-white'
            : mood === 'worried'
            ? 'bg-rose-500 text-white'
            : 'bg-amber-500 text-slate-950'
        }`}
      >
        {isFrozen || mood === 'frozen'
          ? '🧊'
          : mood === 'celebrating'
          ? '✨'
          : mood === 'worried'
          ? '!'
          : mood === 'sleepy'
          ? '💤'
          : '🔥'}
      </span>
    </motion.div>
  );
};

/**
 * Queued Milestone Celebration Modal (3, 7, 14, 30, 60, 100 days).
 * Never stacks multiple modals: displays queue index (e.g. 1/2) and advances cleanly.
 */
export interface MilestoneCelebrationItem {
  key: string;
  habitName: string;
  streak: number;
  level: FlameLevel;
}

export const MilestoneCelebrationModal: React.FC<{
  queue: MilestoneCelebrationItem[];
  language: Language;
  numberStyle: NumberStyle;
  motionTier: MotionTier;
  onDismissCurrent: () => void;
}> = ({ queue, language, numberStyle, motionTier, onDismissCurrent }) => {
  if (queue.length === 0) return null;
  const current = queue[0];
  const isAr = language === 'ar';
  const motionCfg = getMotionConfig(motionTier);
  const meta = FLAME_LEVEL_META[current.level];

  return (
    <AnimatePresence>
      <motion.div
        key={current.key}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={onDismissCurrent}
      >
        <motion.div
          initial={
            motionCfg.tier === 'off'
              ? { opacity: 1 }
              : { scale: 0.88, y: 20, opacity: 0 }
          }
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={motionCfg.springTransition}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-xs rounded-3xl bg-white dark:bg-slate-900 border-2 border-amber-400/60 p-5 text-center space-y-3.5 shadow-2xl relative overflow-hidden"
        >
          {queue.length > 1 && (
            <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-extrabold tabular-nums">
              {formatDigits(`1/${queue.length}`, language, numberStyle)}
            </span>
          )}

          <div className="flex justify-center pt-1">
            <AnimatedMascotAvatar
              level={current.level}
              mood="celebrating"
              isFrozen={false}
              motionTier={motionTier}
              size="lg"
            />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-extrabold">
              <Trophy className="w-3.5 h-3.5" />
              <span>
                {isAr
                  ? `إنجاز ${formatDigits(current.streak, language, numberStyle)} يوم متتالي!`
                  : `${formatDigits(current.streak, language, numberStyle)}-Tage-Meilenstein!`}
              </span>
            </div>

            <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
              {current.habitName}
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isAr
                ? `وصلت لمستوى "${meta.nameAr}"! شعلول فخور جداً باستمرارك.`
                : `Du hast "${meta.nameDe}" erreicht! Funki feiert deine Serie.`}
            </p>
          </div>

          <button
            type="button"
            onClick={onDismissCurrent}
            className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-extrabold text-xs shadow-md active:scale-95 transition"
          >
            {queue.length > 1
              ? isAr
                ? 'الإنجاز التالي ✨'
                : 'Nächster Erfolg ✨'
              : isAr
              ? 'كمّل الحماس 🔥'
              : 'Weiter so 🔥'}
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

/**
 * Interactive Streak & Character Studio Drawer (opened from Home, Day, or Month screen).
 * Shows all 5 Flame levels + Ember + Frozen, Monthly Freeze Shields wallet, manual freeze activation,
 * and interactive character mood preview.
 */
export const StreakStudioModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  habits: Habit[];
  streakDetailsByHabit: Record<string, HabitStreakDetail>;
  freezeSummary: MonthlyFreezeSummary;
  selectedDate: string;
  language: Language;
  numberStyle: NumberStyle;
  motionTier: MotionTier;
  onActivateManualFreeze: (habitId: string, dateISO: string) => void;
  onChangeMotionTier: (tier: MotionTier) => void;
}> = ({
  isOpen,
  onClose,
  habits,
  streakDetailsByHabit,
  freezeSummary,
  selectedDate,
  language,
  numberStyle,
  motionTier,
  onActivateManualFreeze,
  onChangeMotionTier,
}) => {
  const isAr = language === 'ar';
  const [previewMood, setPreviewMood] = useState<MascotMood | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'levels' | 'freezes'>(
    'overview'
  );

  if (!isOpen) return null;

  const activeHabits = habits.filter((h) => h.active);
  const bestDetail = Object.values(streakDetailsByHabit).reduce<
    HabitStreakDetail | undefined
  >((best, cur) => (!best || cur.streak > best.streak ? cur : best), undefined);

  const effectiveLevel: FlameLevel = bestDetail?.level || 'spark';
  const effectiveMood: MascotMood =
    previewMood ||
    (bestDetail?.isFrozen
      ? 'frozen'
      : bestDetail && bestDetail.streak >= 7
      ? 'proud'
      : bestDetail && bestDetail.streak >= 3
      ? 'happy'
      : 'sleepy');

  const moodInfo = MOOD_META[effectiveMood];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-2.5"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md max-h-[86vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-col gap-3 shadow-2xl overflow-hidden"
        >
          {/* Top Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Flame className="w-5 h-5 text-amber-500 fill-amber-500 shrink-0" />
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {isAr
                  ? 'الشعلة وشخصية شعلول والحركة'
                  : 'Flamme, Maskottchen & Bewegung'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mascot Hero Stage */}
          <div
            className={`rounded-2xl border p-3 flex items-center gap-3 ${moodInfo.accentClass}`}
          >
            <AnimatedMascotAvatar
              level={effectiveLevel}
              mood={effectiveMood}
              isFrozen={effectiveMood === 'frozen'}
              motionTier={motionTier}
              size="lg"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-extrabold">
                  {isAr ? moodInfo.labelAr : moodInfo.labelDe}
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-white/70 dark:bg-slate-900/70 tabular-nums">
                  {isAr ? 'أفضل سلسلة:' : 'Beste Serie:'}{' '}
                  {formatDigits(
                    bestDetail?.streak || 0,
                    language,
                    numberStyle
                  )}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed opacity-90">
                {isAr ? moodInfo.msgAr : moodInfo.msgDe}
              </p>
            </div>
          </div>

          {/* Sub-Tabs */}
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
            {[
              {
                id: 'overview',
                label: isAr ? 'المزاج والحركة' : 'Laune & Tempo',
              },
              {
                id: 'levels',
                label: isAr ? 'مستويات الشعلة' : 'Flammen-Stufen',
              },
              {
                id: 'freezes',
                label: isAr
                  ? `التجميد (${formatDigits(freezeSummary.remainingCount, language, numberStyle)})`
                  : `Frost (${formatDigits(freezeSummary.remainingCount, language, numberStyle)})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() =>
                  setActiveTab(tab.id as 'overview' | 'levels' | 'freezes')
                }
                className={`min-h-[38px] px-2 py-1 rounded-xl text-[11px] font-extrabold transition ${
                  activeTab === tab.id
                    ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Scrollable Body */}
          <div className="overflow-y-auto space-y-3 pr-0.5 flex-1">
            {activeTab === 'overview' && (
              <>
                {/* Character Mood Selector */}
                <div className="space-y-1.5">
                  <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    {isAr
                      ? 'جرّب تعبيرات وحالات شعلول الـ ٦:'
                      : 'Teste alle 6 Maskottchen-Stimmungen:'}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        'happy',
                        'proud',
                        'celebrating',
                        'worried',
                        'frozen',
                        'sleepy',
                      ] as MascotMood[]
                    ).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPreviewMood(m)}
                        className={`min-h-[42px] px-2 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                          effectiveMood === m
                            ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300 font-extrabold'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isAr ? MOOD_META[m].labelAr : MOOD_META[m].labelDe}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Milestones Progress Row (3, 7, 14, 30, 60, 100) */}
                <div className="space-y-1.5">
                  <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    {isAr
                      ? 'محطات الإنجاز والاحتفال (تبدأ الشعلة من ٣ أيام):'
                      : 'Meilensteine (Flamme startet ab 3 Tagen):'}
                  </p>
                  <div className="grid grid-cols-6 gap-1">
                    {STREAK_MILESTONES.map((ms) => {
                      const unlocked = (bestDetail?.streak || 0) >= ms;
                      return (
                        <div
                          key={ms}
                          className={`py-2 rounded-xl border text-center flex flex-col items-center justify-center gap-0.5 ${
                            unlocked
                              ? 'bg-amber-500/15 border-amber-500/50 text-amber-600 dark:text-amber-300 font-extrabold'
                              : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-400'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span className="text-xs tabular-nums">
                            {formatDigits(ms, language, numberStyle)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Motion Tier Tester (Full / Lite / Off) */}
                <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                  <p className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    {isAr
                      ? 'مستوى الحركة والأنيميشن (Full / Lite / Off):'
                      : 'Bewegungsstufe (Full / Lite / Off):'}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        {
                          id: 'full',
                          ar: 'كامل (Full)',
                          de: 'Voll (Full)',
                        },
                        {
                          id: 'lite',
                          ar: 'خفيف (Lite)',
                          de: 'Leicht (Lite)',
                        },
                        {
                          id: 'off',
                          ar: 'هادئ (Off)',
                          de: 'Aus (Off)',
                        },
                      ] as const
                    ).map((tierOpt) => (
                      <button
                        key={tierOpt.id}
                        type="button"
                        onClick={() => onChangeMotionTier(tierOpt.id)}
                        className={`min-h-[42px] px-2 rounded-xl border text-xs font-extrabold transition ${
                          motionTier === tierOpt.id
                            ? 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 border-slate-900 dark:border-amber-500'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isAr ? tierOpt.ar : tierOpt.de}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'levels' && (
              <div className="space-y-2">
                {(
                  [
                    'ember',
                    'spark',
                    'normal',
                    'big',
                    'blazing',
                    'legendary',
                  ] as FlameLevel[]
                ).map((lvl) => {
                  const m = FLAME_LEVEL_META[lvl];
                  return (
                    <div
                      key={lvl}
                      className={`p-2.5 rounded-2xl border flex items-center justify-between gap-3 ${m.badgeBg}`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AnimatedMascotAvatar
                          level={lvl}
                          mood={lvl === 'legendary' ? 'celebrating' : 'happy'}
                          isFrozen={false}
                          motionTier={motionTier}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-extrabold truncate ${m.textClass}`}
                          >
                            {isAr ? m.nameAr : m.nameDe}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            {isAr ? m.daysAr : m.daysDe}
                          </p>
                        </div>
                      </div>
                      <Flame className={`w-5 h-5 shrink-0 ${m.flameFill}`} />
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'freezes' && (
              <div className="space-y-3">
                {/* Freeze Shield Explanation & Counter */}
                <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/30 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-sky-500" />
                      <span>
                        {isAr
                          ? 'دروع تجميد الشعلة هذا الشهر'
                          : 'Frost-Schutzschilde diesen Monat'}
                      </span>
                    </span>
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-sky-500 text-white tabular-nums">
                      {formatDigits(
                        `${freezeSummary.remainingCount}/${freezeSummary.totalAvailable}`,
                        language,
                        numberStyle
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isAr
                      ? `بيكون عندك درعين مجاناً كل شهر + درع إضافي لكل ٣ أيام مثالية (أيامك المثالية هذا الشهر: ${formatDigits(
                          freezeSummary.perfectDaysCount,
                          language,
                          numberStyle
                        )}). بحد أقصى يومين تجميد ورا بعض.`
                      : `2 Basis-Schilde pro Monat + 1 Bonus-Schild pro 3 perfekte Tage (Perfekte Tage: ${formatDigits(
                          freezeSummary.perfectDaysCount,
                          language,
                          numberStyle
                        )}). Max. 2 Tage in Folge.`}
                  </p>
                </div>

                {/* Per-Habit Freeze Status & Manual Use Button */}
                <div className="space-y-2">
                  {activeHabits.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-3">
                      {isAr
                        ? 'أضف عادات أولاً لحماية سلسلتها بدرع التجميد.'
                        : 'Füge zuerst Gewohnheiten hinzu.'}
                    </p>
                  ) : (
                    activeHabits.map((h) => {
                      const det = streakDetailsByHabit[h.id];
                      const isFrozenNow = det?.isFrozen;
                      const isMeltingNow = det?.isMeltingToday;
                      const canFreeze =
                        freezeSummary.remainingCount > 0 && !isFrozenNow;

                      return (
                        <div
                          key={h.id}
                          className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
                              {h.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {isFrozenNow
                                ? isAr
                                  ? '🧊 درع الجليد مفعل ويحمي السلسلة'
                                  : '🧊 Frost-Schild aktiv'
                                : isMeltingNow
                                ? isAr
                                  ? '💧 ذاب الجليد وعادت الشعلة اليوم!'
                                  : '💧 Eis geschmolzen, Flamme aktiv!'
                                : isAr
                                ? `السلسلة الحالية: ${formatDigits(
                                    det?.streak || 0,
                                    language,
                                    numberStyle
                                  )} يوم`
                                : `Aktuelle Serie: ${formatDigits(
                                    det?.streak || 0,
                                    language,
                                    numberStyle
                                  )} Tage`}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={!canFreeze}
                            onClick={() =>
                              onActivateManualFreeze(h.id, selectedDate)
                            }
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold flex items-center gap-1 shrink-0 transition ${
                              isFrozenNow
                                ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300 border border-sky-500/40'
                                : canFreeze
                                ? 'bg-sky-500 text-white active:scale-95 shadow-2xs'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Snowflake className="w-3.5 h-3.5" />
                            <span>
                              {isFrozenNow
                                ? isAr
                                  ? 'مُجمدة 🧊'
                                  : 'Gefroren 🧊'
                                : isAr
                                ? 'تجميد اليوم'
                                : 'Heute einfrieren'}
                            </span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
