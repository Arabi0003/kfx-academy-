import { IMAGES } from './assets';
import type { GalleryItem } from '../types';

export const GALLERY_ITEMS: GalleryItem[] = [
  { id: 'portrait', category: 'Portraits', caption: 'Khalifa, founder portrait', ...IMAGES.founder },
  { id: 'kaftan', category: 'Lifestyle', caption: 'Khalifa in a light kaftan', ...IMAGES.kaftan },
  { id: 'seated', category: 'Portraits', caption: 'A moment with the community', ...IMAGES.community },
  { id: 'blue', category: 'Lifestyle', caption: 'Khalifa in a blue-grey kaftan', ...IMAGES.blueKaftan },
  { id: 'event', category: 'Events', caption: 'At a FundedNext event', ...IMAGES.fundednext },
  { id: 'casual', category: 'Lifestyle', caption: 'Khalifa, casual', ...IMAGES.casual },
  { id: 'thoughtful', category: 'Lifestyle', caption: 'Focused and thoughtful', ...IMAGES.mentorship },
];

export const GALLERY_CATEGORIES = ['All', 'Portraits', 'Lifestyle', 'Events'] as const;
