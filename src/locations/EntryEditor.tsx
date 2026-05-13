import { useEffect, useState, useCallback } from 'react';
import { EditorAppSDK } from '@contentful/app-sdk';
import { useSDK, useAutoResizer } from '@contentful/react-apps-toolkit';
import {
  Flex,
  Box,
  Spinner,
  Note,
  Select,
  FormControl,
  Badge,
  Text,
  IconButton,
  Tooltip,
} from '@contentful/f36-components';
import { CycleIcon } from '@contentful/f36-icons';
import { css } from 'emotion';
import { SlidePreview } from '../components/SlidePreview';
import { useSlideFields, useSlideDeckFields } from '../hooks/useSlideFields';
import { DECK_THEME_PRESETS } from '../types';
import type { DesignTokens, DeckTheme } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEntry = Record<string, any>;

const LOCALES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'de-DE', label: 'German (Germany)' },
  { code: 'es-419', label: 'Spanish (Latin America)' },
];

/**
 * Snapshot all field values from the App SDK entry into a locale-keyed map.
 *
 * Non-localized fields (slideType, theme, designTokens, slides) are stored
 * under 'en-US' only. Localized fields get one key per available locale.
 * This shape matches what useSlideFields / useSlideDeckFields expect.
 */
function sdkEntryToCDA(sdk: EditorAppSDK): AnyEntry {
  const sys = sdk.entry.getSys();
  const fields: AnyEntry = {};

  Object.keys(sdk.entry.fields).forEach((fieldId) => {
    const field = sdk.entry.fields[fieldId];
    const fieldValues: AnyEntry = {};

    // Try each locale — non-localized fields will only have en-US
    LOCALES.forEach(({ code }) => {
      try {
        const localeField = field.getForLocale?.(code);
        const val = localeField?.getValue?.();
        if (val !== undefined) fieldValues[code] = val;
      } catch {
        // field not available for this locale — skip silently
      }
    });

    // Always ensure en-US is set — use the direct getter as a guaranteed fallback
    // for non-localized fields where getForLocale may not work
    if (!('en-US' in fieldValues)) {
      const val = field.getValue?.();
      if (val !== undefined) fieldValues['en-US'] = val;
    }

    fields[fieldId] = fieldValues;
  });

  return { sys: { id: sys.id, type: 'Entry' }, fields };
}

// ── Slide entry editor ───────────────────────────────────────────────────────

const SlideEntryEditor = ({ sdk }: { sdk: EditorAppSDK }) => {
  const [locale, setLocale] = useState(sdk.locales.default ?? 'en-US');
  const [entrySnapshot, setEntrySnapshot] = useState<AnyEntry>(() => sdkEntryToCDA(sdk));

  // Sync locale with the Live Preview toolbar locale switcher (and native editor locale switch).
  // sdk.editor.onLocaleSettingsChanged fires whenever the editor locale changes.
  useEffect(() => {
    return sdk.editor.onLocaleSettingsChanged((settings) => {
      const focused = (settings as { focused?: string }).focused;
      if (focused) setLocale(focused);
    });
  }, [sdk]);

  // Re-snapshot whenever any field changes — the snapshot drives the preview directly
  useEffect(() => {
    const unsubscribers: (() => void)[] = [];
    ['title', 'subtitle', 'slideType', 'body', 'designTokens', 'media'].forEach((fieldId) => {
      if (sdk.entry.fields[fieldId]) {
        const unsub = sdk.entry.fields[fieldId].onValueChanged(() => {
          setEntrySnapshot(sdkEntryToCDA(sdk));
        });
        unsubscribers.push(unsub);
      }
    });
    return () => unsubscribers.forEach((u) => u());
  }, [sdk]);

  // onValueChanged fires synchronously for every field change (text, dropdown, reference).
  // Drive the preview directly from the snapshot — no async intermediary.
  const slideFields = useSlideFields(entrySnapshot, locale);

  const slideTypLabel = slideFields.slideType.replace(/-/g, ' ').toUpperCase();

  return (
    <Box className={css({ padding: '24px' })}>
      <Flex justifyContent="space-between" alignItems="center" marginBottom="spacingM">
        <Flex alignItems="center" gap="spacingXs">
          <Badge variant="primary">Slide Preview</Badge>
          {/* Slide type pill — mirrors the label shown in the deck view */}
          <span
            className={css({
              fontSize: '10px',
              fontWeight: 700,
              color: '#555',
              backgroundColor: '#f0f0f0',
              borderRadius: '999px',
              padding: '3px 10px',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            })}
          >
            {slideTypLabel}
          </span>
        </Flex>
        <FormControl className={css({ margin: 0, minWidth: '200px' })}>
          <Select
            value={locale}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setLocale(e.target.value)}
            size="small"
          >
            {LOCALES.map(({ code, label }) => (
              <Select.Option key={code} value={code}>{label}</Select.Option>
            ))}
          </Select>
        </FormControl>
      </Flex>
      <SlidePreview slide={slideFields} locale={locale} />
      <Note variant="neutral" className={css({ marginTop: '16px' })}>
        Assign taxonomy concepts — products, topics, and more — using the{' '}
        <strong>Taxonomy</strong> tab above. Click highlighted fields to jump to them in the editor.
      </Note>
    </Box>
  );
};

/**
 * Renders one linked slide in the deck preview.
 * The entry prop is refreshed every 3 s via CMA polling — CMA entries are
 * already locale-keyed so useSlideFields reads them directly, no normalization needed.
 */
const LiveSlideItem = ({
  entry,
  deckThemeTokens,
  index,
  locale,
}: {
  entry: AnyEntry;
  deckThemeTokens: DesignTokens | null;
  index: number;
  locale: string;
}) => {
  // The CPA polling in SlideDeckEntryEditor updates the entry prop every 3 s.
  // Drive the preview directly from the prop — no WebSocket intermediary that
  // could return a stale non-null value and override the fresh CPA data.
  const rawSlideFields = useSlideFields(entry, locale);

  // Apply deck theme colors on top of the slide's own structural tokens
  const slideFields = useMemo(() => {
    if (!deckThemeTokens) return rawSlideFields;
    return {
      ...rawSlideFields,
      designTokens: {
        ...deckThemeTokens,
        layout: rawSlideFields.designTokens.layout,
        fontFamily: rawSlideFields.designTokens.fontFamily,
        logoPosition: rawSlideFields.designTokens.logoPosition,
      },
    };
  }, [rawSlideFields, deckThemeTokens]);

  const slideTypePill = slideFields.slideType.replace(/-/g, ' ').toUpperCase();

  return (
    <div>
      {/* Slide label row — mirrors SlideDeckPreview styling */}
      <div className={css({ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' })}>
        <span
          className={css({
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: '24px', height: '24px', borderRadius: '50%',
            backgroundColor: '#0082FB', color: '#fff',
            fontSize: '11px', fontWeight: 700, flexShrink: 0,
          })}
        >
          {index + 1}
        </span>
        <span
          className={css({
            fontSize: '13px', fontWeight: 600, color: '#333',
            overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis',
          })}
        >
          {slideFields.title}
        </span>
        <span
          className={css({
            fontSize: '10px', fontWeight: 600, color: '#888',
            backgroundColor: '#f0f0f0', borderRadius: '999px', padding: '2px 8px',
            flexShrink: 0, textTransform: 'uppercase', letterSpacing: '0.05em',
          })}
        >
          {slideTypePill}
        </span>
      </div>
      <SlidePreview slide={slideFields} index={index} locale={locale} />
    </div>
  );
};

// ── Slide deck entry editor ──────────────────────────────────────────────────

const SlideDeckEntryEditor = ({ sdk }: { sdk: EditorAppSDK }) => {
  const [locale, setLocale] = useState(sdk.locales.default ?? 'en-US');
  const [resolvedSlides, setResolvedSlides] = useState<AnyEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [deckSnapshot, setDeckSnapshot] = useState<AnyEntry>(() => sdkEntryToCDA(sdk));

  // Sync locale with the Live Preview toolbar locale switcher.
  useEffect(() => {
    return sdk.editor.onLocaleSettingsChanged((settings) => {
      const focused = (settings as { focused?: string }).focused;
      if (focused) setLocale(focused);
    });
  }, [sdk]);

  const fetchSlides = useCallback(async (showSpinner = false) => {
    const slidesField = sdk.entry.fields['slides'];
    if (!slidesField) return;
    const slideLinks: Array<{ sys: { id: string } }> = slidesField.getValue() ?? [];
    if (slideLinks.length === 0) { setResolvedSlides([]); return; }
    if (showSpinner) setLoading(true);
    try {
      // CMA always returns locale-keyed fields (the format useSlideFields expects)
      // and always reflects the latest auto-saved draft — no token or normalization needed.
      const entries = await Promise.all(
        slideLinks.map((link) => sdk.cma.entry.get({ entryId: link.sys.id }).catch(() => null))
      );
      setResolvedSlides(entries.filter((e): e is AnyEntry => e !== null));
    } catch (err) {
      console.error('Failed to resolve slides', err);
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [sdk]);

  // Initial load with spinner
  useEffect(() => {
    fetchSlides(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll CMA every 3 s — catches slide field changes made in the slide-out panel
  useEffect(() => {
    const id = setInterval(() => fetchSlides(false), 3000);
    return () => clearInterval(id);
  }, [fetchSlides]);

  // Re-fetch immediately when the slides array itself changes (add/remove/reorder)
  useEffect(() => {
    if (!sdk.entry.fields['slides']) return;
    const unsub = sdk.entry.fields['slides'].onValueChanged(() => {
      fetchSlides(true);
      setDeckSnapshot(sdkEntryToCDA(sdk));
    });
    return unsub;
  }, [sdk, fetchSlides]);

  // Watch title/description/coverImage/theme for live preview updates
  useEffect(() => {
    const unsubscribers: (() => void)[] = [];
    ['title', 'description', 'coverImage', 'theme'].forEach((fieldId) => {
      if (sdk.entry.fields[fieldId]) {
        const unsub = sdk.entry.fields[fieldId].onValueChanged(() => {
          setDeckSnapshot(sdkEntryToCDA(sdk));
        });
        unsubscribers.push(unsub);
      }
    });
    return () => unsubscribers.forEach((u) => u());
  }, [sdk]);

  // Derive deck info and theme tokens directly from the snapshot.
  // onValueChanged keeps deckSnapshot current for title/description/theme.
  const deckInfo = useSlideDeckFields(deckSnapshot, [], locale);
  const deckThemeTokens = deckInfo.theme
    ? (DECK_THEME_PRESETS[deckInfo.theme as DeckTheme] ?? null)
    : null;

  const total = resolvedSlides.length;

  return (
    <Box className={css({ padding: '24px' })}>
      <Flex justifyContent="space-between" alignItems="center" marginBottom="spacingM">
        <Badge variant="primary">Slide Deck Preview</Badge>
        <Flex alignItems="center" gap="spacingXs">
          {/* Manual refresh as a fallback — Live Preview WebSocket handles most updates automatically */}
          <Tooltip content="Manually re-fetch slides from Contentful" placement="top">
            <IconButton
              variant="secondary"
              icon={<CycleIcon />}
              aria-label="Refresh slides"
              size="small"
              isDisabled={loading}
              onClick={() => fetchSlides()}
            />
          </Tooltip>
          <FormControl className={css({ margin: 0, minWidth: '200px' })}>
            <Select
              value={locale}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setLocale(e.target.value)}
              size="small"
            >
              {LOCALES.map(({ code, label }) => (
                <Select.Option key={code} value={code}>{label}</Select.Option>
              ))}
            </Select>
          </FormControl>
        </Flex>
      </Flex>

      {loading ? (
        <Flex justifyContent="center" alignItems="center" className={css({ height: '200px' })}>
          <Spinner size="large" />
          <Text className={css({ marginLeft: '12px' })}>Loading slides…</Text>
        </Flex>
      ) : (
        <div className={css({ display: 'flex', flexDirection: 'column', gap: '0' })}>
          {/* Deck header */}
          <div className={css({ marginBottom: '24px' })}>
            <div className={css({ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' })}>
              <h2 className={css({ margin: 0, fontSize: 'clamp(16px, 2vw, 22px)', fontWeight: 700, color: '#1a1a2e', lineHeight: 1.3 })}>
                {deckInfo.title}
              </h2>
              <Badge variant="secondary" className={css({ flexShrink: 0 })}>
                {total} slide{total !== 1 ? 's' : ''}
              </Badge>
            </div>
            {deckInfo.description && (
              <Text fontColor="gray600" className={css({ fontSize: '14px', lineHeight: 1.5 })}>
                {deckInfo.description}
              </Text>
            )}
          </div>

          {total === 0 ? (
            <div className={css({ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px', border: '2px dashed #d0d0d0', borderRadius: '10px', color: '#aaa', fontSize: '14px' })}>
              No slides in this deck yet. Add slides using the entry editor.
            </div>
          ) : (
            <div className={css({ display: 'flex', flexDirection: 'column', gap: '32px' })}>
              {resolvedSlides.map((slide, i) => (
                <LiveSlideItem
                  key={slide?.sys?.id ?? i}
                  entry={slide}
                  deckThemeTokens={deckThemeTokens}
                  index={i}
                  locale={locale}
                />
              ))}
            </div>
          )}

          {/* Footer */}
          <div className={css({ marginTop: '32px', paddingTop: '16px', borderTop: '1px solid #e8e8e8', display: 'flex', justifyContent: 'flex-end' })}>
            <Text fontColor="gray400" className={css({ fontSize: '12px' })}>
              {total} slide{total !== 1 ? 's' : ''} · Meta Slide Library
            </Text>
          </div>
        </div>
      )}

      <Note variant="neutral" className={css({ marginTop: '16px' })}>
        Assign taxonomy — products, audience, format, region — using the{' '}
        <strong>Taxonomy</strong> tab above. Click highlighted fields to jump to them in the editor.
      </Note>
    </Box>
  );
};

// ── Main entry editor dispatcher ─────────────────────────────────────────────

const EntryEditor = () => {
  useAutoResizer();
  const sdk = useSDK<EditorAppSDK>();
  const contentTypeId = sdk.ids.contentType;

  if (contentTypeId === 'slide') {
    return <SlideEntryEditor sdk={sdk} />;
  }

  if (contentTypeId === 'slideDeck') {
    return <SlideDeckEntryEditor sdk={sdk} />;
  }

  return (
    <Box className={css({ padding: '24px' })}>
      <Note variant="warning">
        This app only renders previews for <strong>Slide</strong> and <strong>Slide Deck</strong> content types.
        Current content type: <code>{contentTypeId}</code>
      </Note>
    </Box>
  );
};

export default EntryEditor;
