import { MotionTier } from '../data/models';

export interface MotionConfig {
  tier: MotionTier;
  springTransition: {
    type: 'spring' | 'tween';
    stiffness?: number;
    damping?: number;
    duration?: number;
  };
  screenSlideDuration: number;
  enableParticles: boolean;
  enableIdleLoops: boolean;
}

export function getMotionConfig(tier: MotionTier): MotionConfig {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const effectiveTier: MotionTier = prefersReduced ? 'off' : tier;

  if (effectiveTier === 'off') {
    return {
      tier: 'off',
      springTransition: { type: 'tween', duration: 0.01 },
      screenSlideDuration: 0,
      enableParticles: false,
      enableIdleLoops: false,
    };
  }

  if (effectiveTier === 'lite') {
    return {
      tier: 'lite',
      springTransition: { type: 'tween', duration: 0.16 },
      screenSlideDuration: 150,
      enableParticles: false,
      enableIdleLoops: false,
    };
  }

  return {
    tier: 'full',
    springTransition: {
      type: 'spring',
      stiffness: 380,
      damping: 26,
    },
    screenSlideDuration: 240,
    enableParticles: true,
    enableIdleLoops: true,
  };
}
