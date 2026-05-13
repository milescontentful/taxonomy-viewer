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
} from '@contentful/f36-components';
import { css } from 'emotion';
import { SlidePreview } from '../components/SlidePreview';
import { SlideDeckPreview } from '../components/SlideDeckPreview';
import { useSlideFields, useSlideDeckFields } from '../hooks/useSlideFields';
import type { SlideFields, SlideDeckFields } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEntry = Record<string, any>;

const LOCALES = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'de-DE', label: 'German (Germany)' },
  { code: 'es-419', label: 'Spanish (Latin America)' },
];

// ── Slide entry editor ───────────────────────────────────────────────────────

const SlideEntryEditor = ({ sdk }: { sdk: EditorAppSDK }) => {
  const [locale, setLocale] = useState('en-US');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [entry, setEntry] = useState<AnyEntry>(sdk.entry as any);

  // Subscribe to field changes for live updates
  useEffect(() => {
    const unsubscribers: (() => void)[] = [];
    const fields = ['title', 'subtitle', 'slideType', 'body', 'designTokens', 'media'];

    fields.forEach((fieldId) => {
      if (sdk.entry.fields[fieldId]) {
        const unsub = sdk.entry.fields[fieldId].onValueChanged(() => {
          // Re-snapshot entire entry when any field changes
          setEntry((prev) => ({ ...prev, _rev: Date.now() }));
        });
        unsubscribers.push(unsub);
      }
    });
    return () => unsubscribers.forEach((u) => u());
  }, [sdk]);

  const liveEntry = useCallback((): AnyEntry => {
    const fields: AnyEntry = {};
    Object.keys(sdk.entry.fields).forEach((fieldId) => {
      fields[fieldId] = sdk.entry.fields[fieldId].getValue
        ? { 'en-US': sdk.entry.fields[fieldId].getValue() }
        : {};
      // Also get locale-specific value if different
      LOCALES.forEach(({ code }) => {
        try {
          const val = sdk.entry.fields[fieldId].getForLocale?.(code)?.getValue?.();
          if (val !== undefined) fields[fieldId][code] = val;
        } catch {
          // field may not be localized — ignore
        }
      });
    });
    return { fields };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sdk, entry._rev]);

  const slideFields: SlideFields = useSlideFields(liveEntry(), locale);

  return (
    <Box className={css({ padding: '24px' })}>
      <Flex justifyContent="space-between" alignItems="center" marginBottom="spacingM">
        <Badge variant="primary">Slide Preview</Badge>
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
      <SlidePreview slide={slideFields} />
      <Note variant="neutral" className={css({ marginTop: '16px' })}>
        Assign taxonomy concepts — products, topics, and more — using the{' '}
        <strong>Taxonomy</strong> tab above. Changes to fields update the preview in real time.
      </Note>
    </Box>
  );
};

// ── Slide deck entry editor ──────────────────────────────────────────────────

const SlideDeckEntryEditor = ({ sdk }: { sdk: EditorAppSDK }) => {
  const [locale, setLocale] = useState('en-US');
  const [resolvedSlides, setResolvedSlides] = useState<AnyEntry[]>([]);
  const [loading, setLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [deckEntry, setDeckEntry] = useState<AnyEntry>(sdk.entry as any);

  const fetchSlides = useCallback(async () => {
    const slidesField = sdk.entry.fields['slides'];
    if (!slidesField) return;
    const slideLinks: Array<{ sys: { id: string } }> = slidesField.getValue() ?? [];
    if (slideLinks.length === 0) {
      setResolvedSlides([]);
      return;
    }
    setLoading(true);
    try {
      const entries = await Promise.all(
        slideLinks.map(async (link) => {
          const entry = await sdk.cma.entry.get({ entryId: link.sys.id });
          return entry as unknown as AnyEntry;
        })
      );
      setResolvedSlides(entries);
    } catch (err) {
      console.error('Failed to resolve slides', err);
    } finally {
      setLoading(false);
    }
  }, [sdk]);

  useEffect(() => {
    fetchSlides();
  }, [fetchSlides]);

  // Re-fetch when slides field changes (slide added/removed/reordered)
  useEffect(() => {
    if (!sdk.entry.fields['slides']) return;
    const unsub = sdk.entry.fields['slides'].onValueChanged(() => {
      fetchSlides();
      setDeckEntry((prev) => ({ ...prev, _rev: Date.now() }));
    });
    return unsub;
  }, [sdk, fetchSlides]);

  // Watch title/description/coverImage for live preview updates
  useEffect(() => {
    const unsubscribers: (() => void)[] = [];
    ['title', 'description', 'coverImage'].forEach((fieldId) => {
      if (sdk.entry.fields[fieldId]) {
        const unsub = sdk.entry.fields[fieldId].onValueChanged(() => {
          setDeckEntry((prev) => ({ ...prev, _rev: Date.now() }));
        });
        unsubscribers.push(unsub);
      }
    });
    return () => unsubscribers.forEach((u) => u());
  }, [sdk]);

  const liveEntry = useCallback((): AnyEntry => {
    const fields: AnyEntry = {};
    ['title', 'description', 'coverImage'].forEach((fieldId) => {
      if (sdk.entry.fields[fieldId]) {
        fields[fieldId] = { 'en-US': sdk.entry.fields[fieldId].getValue() };
        LOCALES.forEach(({ code }) => {
          try {
            const val = sdk.entry.fields[fieldId].getForLocale?.(code)?.getValue?.();
            if (val !== undefined) fields[fieldId][code] = val;
          } catch {
            // not localized
          }
        });
      }
    });
    return { fields };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sdk, deckEntry._rev]);

  const deckFields: SlideDeckFields = useSlideDeckFields(liveEntry(), resolvedSlides, locale);

  return (
    <Box className={css({ padding: '24px' })}>
      <Flex justifyContent="space-between" alignItems="center" marginBottom="spacingM">
        <Badge variant="primary">Slide Deck Preview</Badge>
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

      {loading ? (
        <Flex justifyContent="center" alignItems="center" className={css({ height: '200px' })}>
          <Spinner size="large" />
          <Text className={css({ marginLeft: '12px' })}>Loading slides…</Text>
        </Flex>
      ) : (
        <SlideDeckPreview deck={deckFields} />
      )}

      <Note variant="neutral" className={css({ marginTop: '16px' })}>
        Assign taxonomy — products, audience, format, region — using the{' '}
        <strong>Taxonomy</strong> tab above. Navigate slides using the controls above.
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
