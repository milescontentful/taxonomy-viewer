export type SlideType =
  | 'title-slide'
  | 'section-break'
  | 'body'
  | 'statistics'
  | 'quote'
  | 'case-study'
  | 'image-full';

export interface DesignTokens {
  backgroundColor: string;
  accentColor: string;
  layout: 'one-column' | 'two-column' | 'full-bleed';
  fontFamily: string;
  logoPosition: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'none';
}

export const DEFAULT_DESIGN_TOKENS: DesignTokens = {
  backgroundColor: '#FFFFFF',
  accentColor: '#0082FB',
  layout: 'one-column',
  fontFamily: 'sans-serif',
  logoPosition: 'bottom-right',
};

export interface SlideFields {
  title: string;
  subtitle?: string;
  slideType: SlideType;
  body?: unknown; // Rich Text document
  designTokens?: DesignTokens;
  mediaUrl?: string;
  mediaAlt?: string;
}

export interface SlideDeckFields {
  title: string;
  description?: string;
  coverImageUrl?: string;
  slides: SlideFields[];
}

export interface AppInstallationParameters {
  deliveryToken?: string;
  previewToken?: string;
}
