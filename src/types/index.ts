export interface ImageAsset {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface SectionProps {
  /** When true the section shows a "learn more" link to its stand-alone page. */
  more?: boolean;
}

export type GalleryCategory = 'Portraits' | 'Lifestyle' | 'Events';

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: GalleryCategory;
  width: number;
  height: number;
}
