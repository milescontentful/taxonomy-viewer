import { useMemo } from 'react';
import type { SlideFields, SlideDeckFields, DesignTokens, SlideType } from '../types';
import { DEFAULT_DESIGN_TOKENS } from '../types';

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

    const slides: SlideFields[] = resolvedSlides.map((slideEntry) => {
      const rawTokens = getField<Partial<DesignTokens>>(slideEntry, 'designTokens', locale);
      const mediaAsset = getField<AnyEntry>(slideEntry, 'media', locale);
      const mediaUrl = mediaAsset?.fields?.file?.['en-US']?.url
        ? `https:${mediaAsset.fields.file['en-US'].url}`
        : undefined;

      return {
        title: getField<string>(slideEntry, 'title', locale) ?? 'Untitled Slide',
        subtitle: getField<string>(slideEntry, 'subtitle', locale),
        slideType: (getField<string>(slideEntry, 'slideType', locale) as SlideType) ?? 'body',
        body: getField<unknown>(slideEntry, 'body', locale),
        designTokens: rawTokens ? { ...DEFAULT_DESIGN_TOKENS, ...rawTokens } : DEFAULT_DESIGN_TOKENS,
        mediaUrl,
        mediaAlt: getField<string>(slideEntry, 'title', locale),
      };
    });

    return {
      title: getField<string>(entry, 'title', locale) ?? 'Untitled Deck',
      description: getField<string>(entry, 'description', locale),
      coverImageUrl,
      slides,
    };
  }, [entry, resolvedSlides, locale]);
}
