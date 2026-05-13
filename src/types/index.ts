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

export type DeckTheme = 'dark' | 'light' | 'brand-blue' | 'instagram' | 'vivid-green';

/** Maps the deck-level Theme dropdown to a full DesignTokens preset. */
export const DECK_THEME_PRESETS: Record<DeckTheme, DesignTokens> = {
  dark: {
    backgroundColor: '#1a1a2e',
    accentColor: '#0082FB',
    layout: 'one-column',
    fontFamily: 'sans-serif',
    logoPosition: 'bottom-right',
  },
  light: {
    backgroundColor: '#ffffff',
    accentColor: '#0082FB',
    layout: 'one-column',
    fontFamily: 'sans-serif',
    logoPosition: 'bottom-right',
  },
  'brand-blue': {
    backgroundColor: '#0082FB',
    accentColor: '#ffffff',
    layout: 'one-column',
    fontFamily: 'sans-serif',
    logoPosition: 'bottom-right',
  },
  instagram: {
    backgroundColor: '#833AB4',
    accentColor: '#ffffff',
    layout: 'one-column',
    fontFamily: 'sans-serif',
    logoPosition: 'bottom-right',
  },
  'vivid-green': {
    backgroundColor: '#1a1a2e',
    accentColor: '#00c853',
    layout: 'one-column',
    fontFamily: 'sans-serif',
    logoPosition: 'bottom-right',
  },
};

export interface SlideFields {
  entryId?: string;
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
  theme?: DeckTheme;
  slides: SlideFields[];
}

export interface AppInstallationParameters {
  deliveryToken?: string;
  previewToken?: string;
  openAiApiKey?: string;
}
