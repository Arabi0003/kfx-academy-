// Written by KFX_REFINE.sh. Change a 'position' (for example '50% 20%') to choose which part of a photograph stays visible when it is cropped.
import hero1Sm from '../assets/hero/hero-1-sm.webp';
import hero1Lg from '../assets/hero/hero-1-lg.webp';
import hero2Sm from '../assets/hero/hero-2-sm.webp';
import hero2Lg from '../assets/hero/hero-2-lg.webp';
import hero3Sm from '../assets/hero/hero-3-sm.webp';
import hero3Lg from '../assets/hero/hero-3-lg.webp';
import hero4Sm from '../assets/hero/hero-4-sm.webp';
import hero4Lg from '../assets/hero/hero-4-lg.webp';
import hero5Sm from '../assets/hero/hero-5-sm.webp';
import hero5Lg from '../assets/hero/hero-5-lg.webp';
import hero6Sm from '../assets/hero/hero-6-sm.webp';
import hero6Lg from '../assets/hero/hero-6-lg.webp';
import hero7Sm from '../assets/hero/hero-7-sm.webp';
import hero7Lg from '../assets/hero/hero-7-lg.webp';
import hero8Sm from '../assets/hero/hero-8-sm.webp';
import hero8Lg from '../assets/hero/hero-8-lg.webp';

export interface HeroSlide {
  id: number;
  sm: string;
  lg: string;
  position: string;
}

export const HERO_SLIDES: HeroSlide[] = [
  { id: 1, sm: hero1Sm, lg: hero1Lg, position: '50% 40%' },
  { id: 2, sm: hero2Sm, lg: hero2Lg, position: '50% 40%' },
  { id: 3, sm: hero3Sm, lg: hero3Lg, position: '50% 40%' },
  { id: 4, sm: hero4Sm, lg: hero4Lg, position: '50% 40%' },
  { id: 5, sm: hero5Sm, lg: hero5Lg, position: '50% 40%' },
  { id: 6, sm: hero6Sm, lg: hero6Lg, position: '50% 40%' },
  { id: 7, sm: hero7Sm, lg: hero7Lg, position: '50% 40%' },
  { id: 8, sm: hero8Sm, lg: hero8Lg, position: '50% 40%' },
];
