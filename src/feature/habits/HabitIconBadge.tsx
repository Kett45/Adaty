import React from 'react';
import {
  Apple,
  BookOpen,
  Brain,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Heart,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { HABIT_COLORS } from '../../core/habitUtils';

export const HabitIconBadge: React.FC<{
  icon: string;
  color: string;
  size?: 'sm' | 'md';
}> = ({ icon, color, size = 'md' }) => {
  const colorObj =
    HABIT_COLORS.find((c) => c.id === color) || HABIT_COLORS[0];

  const renderIcon = () => {
    const cls = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
    switch (icon) {
      case 'droplets':
        return <Droplets className={cls} />;
      case 'book':
        return <BookOpen className={cls} />;
      case 'dumbbell':
        return <Dumbbell className={cls} />;
      case 'moon':
        return <Moon className={cls} />;
      case 'sun':
        return <Sun className={cls} />;
      case 'heart':
        return <Heart className={cls} />;
      case 'apple':
        return <Apple className={cls} />;
      case 'brain':
        return <Brain className={cls} />;
      case 'coffee':
        return <Coffee className={cls} />;
      case 'footprints':
        return <Footprints className={cls} />;
      case 'sparkles':
        return <Sparkles className={cls} />;
      case 'flame':
      default:
        return <Flame className={cls} />;
    }
  };

  const boxSize = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';

  return (
    <div
      className={`${boxSize} ${colorObj.softBg} ${colorObj.textClass} border ${colorObj.borderClass} flex items-center justify-center shrink-0`}
    >
      {renderIcon()}
    </div>
  );
};
