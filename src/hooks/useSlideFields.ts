import { useMemo } from 'react';
import type { SlideFields, SlideDeckFields, DesignTokens, SlideType, DeckTheme } from '../types';
import { DEFAULT_DESIGN_TOKENS, DECK_THEME_PRESETS } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEntry = Record<string, any>;

/**
 * Extract a localized field value, falling back through en-US.
 */
function getField<T>(entry: AnyEntry, field: string, locale: string): T | undefined {
  const fieldData = entry?.fields?.[field];
  if (!fieldData) return undefined;
  return (fieldData[locale] ?? fieldData['en-US'] ?? undefined) as T | undefined;
}

/**
 * Build SlideFields from a raw Contentful entry (CMA shape).
 */
export function useSlideFields(entry: AnyEntry, locale: string): SlideFields {
  return useMemo(() => {
    const rawTokens = getField<Partial<DesignTokens>>(entry, 'designTokens', locale);
    const mediaAsset = getField<AnyEntry>(entry, 'media', locale);
    const mediaUrl = mediaAsset?.fields?.file?.['en-US']?.url
      ? `https:${mediaAsset.fields.file['en-US'].url}`
      : mediaAsset?.fields?.file?.[locale]?.url
        ? `https:${mediaAsset.fields.file[locale].url}`
        : undefined;

    return {
      entryId: entry?.sys?.id as string | undefined,
      title: getField<string>(entry, 'title', locale) ?? 'Untitled Slide',
      subtitle: getField<string>(entry, 'subtitle', locale),
      slideType: (getField<string>(entry, 'slideType', locale) as SlideType) ?? 'body',
      body: getField<unknown>(entry, 'body', locale),
      designTokens: rawTokens ? { ...DEFAULT_DESIGN_TOKENS, ...rawTokens } : DEFAULT_DESIGN_TOKENS,
      mediaUrl,
      mediaAlt: getField<string>(entry, 'title', locale),
    };
  }, [entry, locale]);
}

/**
 * Build SlideDeckFields from a raw Contentful entry (CMA shape),
 * using already-resolved slide entries.
 */
export function useSlideDeckFields(
  entry: AnyEntry,
  resolvedSlides: AnyEntry[],
  locale: string
): SlideDeckFields {
  return useMemo(() => {
    const coverImageAsset = getField<AnyEntry>(entry, 'coverImage', locale);
    const coverImageUrl = coverImageAsset?.fields?.file?.['en-US']?.url
      ? `https:${coverImageAsset.fields.file['en-US'].url}`
      : undefined;

    // Deck-level theme: when set, it owns the brand colors for the entire deck.
    // Slides can still override layout, fontFamily, and logoPosition — but backgroundColor
    // and accentColor always come from the deck theme when one is selected.
    const rawTheme = getField<string>(entry, 'theme', locale) as DeckTheme | undefined;
    const deckThemeTokens = rawTheme && DECK_THEME_PRESETS[rawTheme]
      ? DECK_THEME_PRESETS[rawTheme]
      : null;

    const slides: SlideFields[] = resolvedSlides.map((slideEntry) => {
      const rawTokens = getField<Partial<DesignTokens>>(slideEntry, 'designTokens', locale);
      const mediaAsset = getField<AnyEntry>(slideEntry, 'media', locale);
      const mediaUrl = mediaAsset?.fields?.file?.['en-US']?.url
        ? `https:${mediaAsset.fields.file['en-US'].url}`
        : undefined;

      let baseTokens: DesignTokens;
      if (deckThemeTokens) {
        // Deck theme owns colors — slides can only adjust structural tokens
        baseTokens = {
          ...deckThemeTokens,
          layout: rawTokens?.layout ?? deckThemeTokens.layout,
          fontFamily: rawTokens?.fontFamily ?? deckThemeTokens.fontFamily,
          logoPosition: rawTokens?.logoPosition ?? deckThemeTokens.logoPosition,
        };
      } else {
        // No deck theme — slide tokens take full control
        baseTokens = rawTokens
          ? { ...DEFAULT_DESIGN_TOKENS, ...rawTokens }
          : DEFAULT_DESIGN_TOKENS;
      }

      return {
        entryId: slideEntry?.sys?.id as string | undefined,
        title: getField<string>(slideEntry, 'title', locale) ?? 'Untitled Slide',
        subtitle: getField<string>(slideEntry, 'subtitle', locale),
        slideType: (getField<string>(slideEntry, 'slideType', locale) as SlideType) ?? 'body',
        body: getField<unknown>(slideEntry, 'body', locale),
        designTokens: baseTokens,
        mediaUrl,
        mediaAlt: getField<string>(slideEntry, 'title', locale),
      };
    });

    return {
      title: getField<string>(entry, 'title', locale) ?? 'Untitled Deck',
      description: getField<string>(entry, 'description', locale),
      coverImageUrl,
      theme: rawTheme ?? undefined,
      slides,
    };
  }, [entry, resolvedSlides, locale]);
}
