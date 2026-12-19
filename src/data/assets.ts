import logo from '../assets/logos/kfx-logo.webp';
import logoSmall from '../assets/logos/kfx-logo-small.png';
import founderPortrait from '../assets/images/founder-portrait.webp';
import mentorshipPortrait from '../assets/images/mentorship-portrait.webp';
import communityPortrait from '../assets/images/community-portrait.webp';
import fundednextEvent from '../assets/images/fundednext-event.webp';
import classTimetable from '../assets/images/class-timetable.webp';
import galleryCasual from '../assets/images/gallery-casual-arms-crossed.jpg';
import galleryKaftan from '../assets/images/gallery-white-kaftan-standing.webp';
import galleryBlue from '../assets/images/gallery-blue-kaftan.webp';
import type { ImageAsset } from '../types';

export const LOGO = {
  src: logo,
  small: logoSmall,
  aspect: 1287 / 1222,
  alt: 'KFX Elite Trading Academy emblem',
} as const;

type ImageKey = 'founder' | 'mentorship' | 'community' | 'fundednext' | 'timetable' | 'casual' | 'kaftan' | 'blueKaftan';

export const IMAGES: Record<ImageKey, ImageAsset> = {
  founder: {
    src: founderPortrait,
    alt: 'Abubakar Abdullahi Balami (Khalifa), founder of KFX Elite Trading Academy, in a white embroidered kaftan and sunglasses',
    width: 810,
    height: 1080,
  },
  mentorship: {
    src: mentorshipPortrait,
    alt: 'Khalifa, founder of KFX Elite Trading Academy, in a brown cap and beige shirt, looking thoughtfully to the side',
    width: 811,
    height: 1080,
  },
  community: {
    src: communityPortrait,
    alt: 'Khalifa seated in cream traditional attire and an embroidered cap during a community gathering',
    width: 563,
    height: 372,
  },
  fundednext: {
    src: fundednextEvent,
    alt: 'Khalifa smiling at a FundedNext event, wearing a FundedNext cap and T-shirt',
    width: 1000,
    height: 667,
  },
  timetable: {
    src: classTimetable,
    alt: 'KFX Elite Trading beginner class timetable: four weeks, three classes a week on Monday, Wednesday and Friday, 7:00 to 8:30 PM WAT',
    width: 720,
    height: 1080,
  },
  casual: {
    src: galleryCasual,
    alt: 'Khalifa in a brown cap and beige shirt with arms crossed, leaning on a black car',
    width: 810,
    height: 1080,
  },
  kaftan: {
    src: galleryKaftan,
    alt: 'Khalifa in a light kaftan and navy cap standing beside a black car',
    width: 810,
    height: 1080,
  },
  blueKaftan: {
    src: galleryBlue,
    alt: 'Khalifa in a blue-grey kaftan and navy cap leaning on a car bonnet',
    width: 810,
    height: 1080,
  },
};
