import { useState, useEffect, useCallback } from 'react';
import { PageAppSDK } from '@contentful/app-sdk';
import { useSDK } from '@contentful/react-apps-toolkit';
import {
  Flex,
  Box,
  Heading,
  Subheading,
  Text,
  Spinner,
  Note,
  Badge,
  Button,
  TextInput,
  Select,
  FormControl,
  Card,
  Skeleton,
} from '@contentful/f36-components';
import { SearchIcon, CloseIcon } from '@contentful/f36-icons';
import { css } from 'emotion';
import { SlideDeckPreview } from '../components/SlideDeckPreview';
import { useSlideDeckFields } from '../hooks/useSlideFields';
import type { SlideDeckFields } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEntry = Record<string, any>;

interface ConceptOption {
  id: string;
  label: string;
  schemeId: string;
  schemeLabel: string;
}

const LOCALE = 'en-US';

// ── Deck card ───────────────────────────────────────────────────────────────

const DeckCard = ({
  deckEntry,
  resolvedSlides,
  onClick,
  isSelected,
}: {
  deckEntry: AnyEntry;
  resolvedSlides: AnyEntry[];
  onClick: () => void;
  isSelected: boolean;
}) => {
  const deckFields: SlideDeckFields = useSlideDeckFields(deckEntry, resolvedSlides, LOCALE);
  const slideCount = deckFields.slides.length;

  return (
    <Card
      onClick={onClick}
      className={css({
        cursor: 'pointer',
        border: isSelected ? '2px solid #0082FB' : '2px solid transparent',
        transition: 'border-color 0.15s, box-shadow 0.15s',
        ':hover': { boxShadow: '0 2px 12px rgba(0,130,251,0.15)' },
      })}
    >
      {deckFields.coverImageUrl && (
        <img
          src={deckFields.coverImageUrl}
          alt={deckFields.title}
          className={css({ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '4px', marginBottom: '12px', display: 'block' })}
        />
      )}
      <Subheading marginBottom="spacingXs">{deckFields.title}</Subheading>
      {deckFields.description && (
        <Text fontColor="gray600" className={css({ display: 'block', marginBottom: '8px', fontSize: '13px' })}>
          {deckFields.description}
        </Text>
      )}
      <Badge variant="secondary">{slideCount} slide{slideCount !== 1 ? 's' : ''}</Badge>
    </Card>
  );
};

// ── Main Page ────────────────────────────────────────────────────────────────

const Page = () => {
  const sdk = useSDK<PageAppSDK>();
  const [deckEntries, setDeckEntries] = useState<AnyEntry[]>([]);
  const [slidesByDeckId, setSlidesByDeckId] = useState<Record<string, AnyEntry[]>>({});
  const [concepts, setConcepts] = useState<ConceptOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConceptId, setSelectedConceptId] = useState('');
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch slide decks
      const deckResponse = await sdk.cma.entry.getMany({
        query: {
          content_type: 'slideDeck',
          limit: 200,
          order: 'fields.title',
          ...(selectedConceptId
            ? { 'metadata.concepts.sys.id': selectedConceptId }
            : {}),
        },
      });
      const decks = deckResponse.items as unknown as AnyEntry[];
      setDeckEntries(decks);

      // Resolve slides for each deck
      const allSlideIds = new Set<string>();
      decks.forEach((deck) => {
        const slides: Array<{ sys: { id: string } }> = deck.fields?.slides?.['en-US'] ?? [];
        slides.forEach((s) => allSlideIds.add(s.sys.id));
      });

      const slideMap: Record<string, AnyEntry> = {};
      if (allSlideIds.size > 0) {
        const slideIds = Array.from(allSlideIds).slice(0, 100); // CMA limit
        const slideResponse = await sdk.cma.entry.getMany({
          query: { 'sys.id[in]': slideIds.join(','), limit: 100 },
        });
        slideResponse.items.forEach((s) => {
          slideMap[(s as unknown as AnyEntry).sys.id] = s as unknown as AnyEntry;
        });
      }

      const byDeck: Record<string, AnyEntry[]> = {};
      decks.forEach((deck) => {
        const slides: Array<{ sys: { id: string } }> = deck.fields?.slides?.['en-US'] ?? [];
        byDeck[deck.sys.id] = slides.map((s) => slideMap[s.sys.id]).filter(Boolean);
      });
      setSlidesByDeckId(byDeck);

      // Fetch taxonomy concepts for the filter dropdown
      try {
        const conceptsResponse = await sdk.cma.concept.getMany({});
        const conceptOptions: ConceptOption[] = (conceptsResponse.items ?? []).map((c: AnyEntry) => ({
          id: c.sys.id,
          label: c.prefLabel?.['en-US'] ?? c.sys.id,
          schemeId: c.broader?.[0]?.sys?.id ?? '',
          schemeLabel: '',
        }));
        setConcepts(conceptOptions);
      } catch {
        // Taxonomy API may not be accessible from Page SDK — silently skip
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load slide decks.');
    } finally {
      setLoading(false);
    }
  }, [sdk, selectedConceptId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredDecks = deckEntries.filter((deck) => {
    if (!searchQuery) return true;
    const title: string = deck.fields?.title?.['en-US'] ?? '';
    const desc: string = deck.fields?.description?.['en-US'] ?? '';
    const q = searchQuery.toLowerCase();
    return title.toLowerCase().includes(q) || desc.toLowerCase().includes(q);
  });

  const selectedDeck = selectedDeckId ? deckEntries.find((d) => d.sys.id === selectedDeckId) : null;
  const selectedDeckSlides = selectedDeckId ? (slidesByDeckId[selectedDeckId] ?? []) : [];
  const selectedDeckFields: SlideDeckFields | null = selectedDeck
    ? // eslint-disable-next-line react-hooks/rules-of-hooks
      useSlideDeckFields(selectedDeck, selectedDeckSlides, LOCALE)
    : null;

  return (
    <Flex className={css({ height: '100vh', overflow: 'hidden' })}>
      {/* ── Left panel: browser ── */}
      <Box
        className={css({
          width: '340px',
          flexShrink: 0,
          borderRight: '1px solid #e0e0e0',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        })}
      >
        {/* Header */}
        <Box className={css({ padding: '20px 20px 12px', borderBottom: '1px solid #f0f0f0' })}>
          <Heading as="h2" marginBottom="spacingS">Slide Library</Heading>

          {/* Search */}
          <TextInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search decks…"
            aria-label="Search slide decks"
            className={css({ marginBottom: '10px' })}
          />

          {/* Taxonomy filter */}
          {concepts.length > 0 && (
            <FormControl>
              <FormControl.Label>Filter by concept</FormControl.Label>
              <Select
                value={selectedConceptId}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedConceptId(e.target.value)}
                size="small"
              >
                <Select.Option value="">All decks</Select.Option>
                {concepts.map((c) => (
                  <Select.Option key={c.id} value={c.id}>{c.label}</Select.Option>
                ))}
              </Select>
            </FormControl>
          )}

          {selectedConceptId && (
            <Button
              variant="transparent"
              size="small"
              startIcon={<CloseIcon />}
              onClick={() => setSelectedConceptId('')}
              className={css({ marginTop: '4px' })}
            >
              Clear filter
            </Button>
          )}
        </Box>

        {/* Deck list */}
        <Box className={css({ flex: 1, overflowY: 'auto', padding: '12px' })}>
          {loading && (
            <Flex flexDirection="column" gap="spacingS">
              {[1, 2, 3].map((i) => (
                <Skeleton.Container key={i}>
                  <Skeleton.BodyText numberOfLines={3} />
                </Skeleton.Container>
              ))}
            </Flex>
          )}

          {!loading && error && (
            <Note variant="negative">{error}</Note>
          )}

          {!loading && !error && filteredDecks.length === 0 && (
            <Note variant="neutral">
              No slide decks found.{searchQuery || selectedConceptId ? ' Try adjusting your search or filter.' : ' Create your first Slide Deck entry to get started.'}
            </Note>
          )}

          {!loading && !error && (
            <Flex flexDirection="column" gap="spacingS">
              {filteredDecks.map((deck) => (
                <DeckCard
                  key={deck.sys.id}
                  deckEntry={deck}
                  resolvedSlides={slidesByDeckId[deck.sys.id] ?? []}
                  isSelected={deck.sys.id === selectedDeckId}
                  onClick={() => setSelectedDeckId(deck.sys.id === selectedDeckId ? null : deck.sys.id)}
                />
              ))}
            </Flex>
          )}
        </Box>

        <Box className={css({ padding: '12px 20px', borderTop: '1px solid #f0f0f0' })}>
          <Text fontColor="gray500" fontSize="fontSizeS">
            {filteredDecks.length} deck{filteredDecks.length !== 1 ? 's' : ''}
            {selectedConceptId ? ' (filtered)' : ''}
          </Text>
        </Box>
      </Box>

      {/* ── Right panel: preview ── */}
      <Box className={css({ flex: 1, overflowY: 'auto', padding: '32px', backgroundColor: '#f9f9f9' })}>
        {!selectedDeckId && (
          <Flex
            justifyContent="center"
            alignItems="center"
            flexDirection="column"
            gap="spacingM"
            className={css({ height: '100%', minHeight: '400px' })}
          >
            <SearchIcon size="xlarge" variant="muted" />
            <Text fontColor="gray500">Select a slide deck from the left to preview it here.</Text>
          </Flex>
        )}

        {selectedDeckId && selectedDeckFields && (
          <Box className={css({ maxWidth: '900px', margin: '0 auto' })}>
            <SlideDeckPreview deck={selectedDeckFields} />
          </Box>
        )}
      </Box>
    </Flex>
  );
};

export default Page;
