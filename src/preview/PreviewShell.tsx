/**
 * Standalone preview shell — renders outside the Contentful App SDK.
 * Opened via Contentful's native "Content Preview" feature, which already
 * provides a Live Preview toolbar with locale switcher.
 *
 * URL params:
 *   previewToken  – Contentful Preview API access token
 *   locale        – active locale (default: en-US)
 *   spaceId       – override for VITE_CONTENTFUL_SPACE_ID
 *   envId         – override for VITE_CONTENTFUL_ENVIRONMENT_ID
 */
import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ContentfulLivePreviewProvider } from '@contentful/live-preview/react';
import { useContentfulLiveUpdates } from '@contentful/live-preview/react';
import { createPreviewClient } from '../lib/previewClient';
import { useSlideFields, useSlideDeckFields } from '../hooks/useSlideFields';
import { SlidePreview } from '../components/SlidePreview';
import { SlideDeckPreview } from '../components/SlideDeckPreview';
import type { SlideFields, SlideDeckFields } from '../types';
import { css } from 'emotion';

const SPACE_ID_ENV = import.meta.env.VITE_CONTENTFUL_SPACE_ID as string | undefined;
const ENV_ID_DEFAULT = (import.meta.env.VITE_CONTENTFUL_ENVIRONMENT_ID as string | undefined) ?? 'master';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEntry = Record<string, any>;

/**
 * Returns true when a field value is already in locale-keyed format
 * (e.g. { 'en-US': '...', 'de-DE': '...' }).
 * Locale codes match patterns like 'en-US', 'de-DE', 'es-419', 'zh'.
 */
function isLocaleKeyedField(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value as Record<string, unknown>);
  return keys.length > 0 && keys.every((k) => /^[a-z]{2,3}(-[A-Za-z0-9]{2,4})*$/.test(k));
}

/**
 * Ensures every field on the entry is in locale-keyed format.
 * CPA returns flat fields (one locale) unless called with locale:'*'.
 * We now always call with locale:'*', so this is mostly a safety net.
 */
function normalizeCDAEntry(entry: AnyEntry): AnyEntry {
  if (!entry?.fields) return entry;
  const normalized: AnyEntry = {};
  for (const [fieldId, value] of Object.entries(entry.fields)) {
    normalized[fieldId] = isLocaleKeyedField(value) ? value : { 'en-US': value };
  }
  return { ...entry, fields: normalized };
}

// ── Inner Slide Preview ────────────────────────────────────────────────────────

const LiveSlidePreview = ({
  entryId,
  previewToken,
  spaceId,
  envId,
  locale,
}: {
  entryId: string;
  previewToken: string;
  spaceId: string;
  envId: string;
  locale: string;
}) => {
  const [rawEntry, setRawEntry] = useState<AnyEntry | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!spaceId || !previewToken) return;
    const client = createPreviewClient(spaceId, previewToken, envId);
    // locale:'*' returns every locale's fields in one request so switching
    // the URL locale doesn't require a second network call.
    client
      .getEntry(entryId, { locale: '*' })
      .then((e) => setRawEntry(normalizeCDAEntry(e as unknown as AnyEntry)))
      .catch((e) => setError(e.message ?? 'Failed to load entry'));
  }, [entryId, previewToken, spaceId, envId]);

  // Pass locale so live-update subscriptions target the active locale.
  const liveEntry = useContentfulLiveUpdates(rawEntry, { locale });
  const slideFields: SlideFields = useSlideFields(
    liveEntry ? normalizeCDAEntry(liveEntry) : {},
    locale
  );

  if (error) return <ErrorState message={error} />;
  if (!rawEntry) return <LoadingState />;

  return <SlidePreview slide={slideFields} locale={locale} />;
};

// ── Inner Deck Preview ─────────────────────────────────────────────────────────

const LiveDeckPreview = ({
  entryId,
  previewToken,
  spaceId,
  envId,
  locale,
}: {
  entryId: string;
  previewToken: string;
  spaceId: string;
  envId: string;
  locale: string;
}) => {
  const [rawDeck, setRawDeck] = useState<AnyEntry | null>(null);
  const [rawSlides, setRawSlides] = useState<AnyEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!spaceId || !previewToken) return;
    const client = createPreviewClient(spaceId, previewToken, envId);

    // locale:'*' ensures all locale fields are fetched in a single request.
    client
      .getEntry(entryId, { include: 2, locale: '*' })
      .then((deckEntry) => {
        const deck = deckEntry as unknown as AnyEntry;
        setRawDeck(deck);

        // `slides` is a reference field — it may or may not be localized.
        const slideLinks: AnyEntry[] =
          deck.fields?.slides?.['en-US'] ??
          deck.fields?.slides ??
          [];

        const resolvedSlides = slideLinks.filter(
          (s: AnyEntry) => s?.sys?.type !== 'Link' && s?.fields
        );

        if (resolvedSlides.length > 0) {
          setRawSlides(resolvedSlides);
        } else {
          const ids: Array<{ sys: { id: string } }> = slideLinks.filter(
            (s: AnyEntry) => s?.sys?.id
          );
          Promise.all(
            ids.map((l) => client.getEntry(l.sys.id, { locale: '*' }).catch(() => null))
          ).then((results) => {
            setRawSlides(results.filter(Boolean) as AnyEntry[]);
          });
        }
      })
      .catch((e) => setError(e.message ?? 'Failed to load deck'));
  }, [entryId, previewToken, spaceId, envId]);

  // Pass locale so live-update subscriptions target the active locale.
  const liveDeck = useContentfulLiveUpdates(rawDeck, { locale });

  const normalizedSlides = rawSlides.map((s) => normalizeCDAEntry(s));
  const normalizedDeck = liveDeck ? normalizeCDAEntry(liveDeck) : null;

  const deckFields: SlideDeckFields = useSlideDeckFields(
    normalizedDeck ?? {},
    normalizedSlides,
    locale
  );

  if (error) return <ErrorState message={error} />;
  if (!liveDeck) return <LoadingState />;

  return <SlideDeckPreview deck={deckFields} locale={locale} />;
};

// ── Loading / Error ────────────────────────────────────────────────────────────

const LoadingState = () => (
  <div
    className={css({
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '60vh',
      flexDirection: 'column',
      gap: '16px',
    })}
  >
    <div
      className={css({
        width: '40px',
        height: '40px',
        border: '3px solid #e0e0e0',
        borderTopColor: '#0082FB',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
        '@keyframes spin': { to: { transform: 'rotate(360deg)' } },
      })}
    />
    <p className={css({ color: '#888', fontSize: '14px', margin: 0 })}>Loading preview…</p>
  </div>
);

const ErrorState = ({ message }: { message: string }) => (
  <div
    className={css({
      maxWidth: '500px',
      margin: '80px auto',
      padding: '32px',
      backgroundColor: '#fff3f3',
      border: '1px solid #ffcdd2',
      borderRadius: '8px',
      textAlign: 'center',
    })}
  >
    <p className={css({ color: '#c62828', fontWeight: 600, marginBottom: '8px' })}>
      Preview error
    </p>
    <p className={css({ color: '#555', fontSize: '13px', margin: '0 0 12px' })}>{message}</p>
    <p className={css({ color: '#888', fontSize: '12px', margin: 0 })}>
      Make sure your preview token and entry ID are correct.
    </p>
  </div>
);

// ── Route-level pages ──────────────────────────────────────────────────────────

export const SlidePreviewPage = () => {
  const { entryId } = useParams<{ entryId: string }>();
  const [searchParams] = useSearchParams();
  const locale = searchParams.get('locale') ?? 'en-US';
  const previewToken = searchParams.get('previewToken') ?? '';
  const spaceId = searchParams.get('spaceId') ?? SPACE_ID_ENV ?? '';
  const envId = searchParams.get('envId') ?? ENV_ID_DEFAULT;

  if (!entryId) return <ErrorState message="Missing entry ID in URL." />;
  if (!previewToken)
    return (
      <ErrorState message="Missing previewToken URL parameter. Add ?previewToken=YOUR_TOKEN to the URL." />
    );
  if (!spaceId)
    return (
      <ErrorState message="Missing spaceId. Set VITE_CONTENTFUL_SPACE_ID or pass ?spaceId= in the URL." />
    );

  return (
    <ContentfulLivePreviewProvider locale={locale} enableInspectorMode enableLiveUpdates>
      {/* Clean white page — Contentful's Live Preview toolbar sits above this */}
      <div
        className={css({
          minHeight: '100vh',
          backgroundColor: '#f7f7f8',
          padding: '32px 24px',
        })}
      >
        <div className={css({ maxWidth: '900px', margin: '0 auto' })}>
          <LiveSlidePreview
            entryId={entryId}
            previewToken={previewToken}
            spaceId={spaceId}
            envId={envId}
            locale={locale}
          />
        </div>
      </div>
    </ContentfulLivePreviewProvider>
  );
};

export const DeckPreviewPage = () => {
  const { entryId } = useParams<{ entryId: string }>();
  const [searchParams] = useSearchParams();
  const locale = searchParams.get('locale') ?? 'en-US';
  const previewToken = searchParams.get('previewToken') ?? '';
  const spaceId = searchParams.get('spaceId') ?? SPACE_ID_ENV ?? '';
  const envId = searchParams.get('envId') ?? ENV_ID_DEFAULT;

  if (!entryId) return <ErrorState message="Missing entry ID in URL." />;
  if (!previewToken)
    return (
      <ErrorState message="Missing previewToken URL parameter. Add ?previewToken=YOUR_TOKEN to the URL." />
    );
  if (!spaceId)
    return (
      <ErrorState message="Missing spaceId. Set VITE_CONTENTFUL_SPACE_ID or pass ?spaceId= in the URL." />
    );

  return (
    <ContentfulLivePreviewProvider locale={locale} enableInspectorMode enableLiveUpdates>
      <div
        className={css({
          minHeight: '100vh',
          backgroundColor: '#f7f7f8',
          padding: '32px 24px',
        })}
      >
        <div className={css({ maxWidth: '900px', margin: '0 auto' })}>
          <LiveDeckPreview
            entryId={entryId}
            previewToken={previewToken}
            spaceId={spaceId}
            envId={envId}
            locale={locale}
          />
        </div>
      </div>
    </ContentfulLivePreviewProvider>
  );
};
