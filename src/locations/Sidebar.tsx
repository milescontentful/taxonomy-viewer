/**
 * Sidebar — AI Taxonomy Suggester
 *
 * Reads the current Slide or Slide Deck entry, sends its content to GPT-4o,
 * and suggests taxonomy concepts from the Meta concept library.
 * Editors can review and apply suggestions with one click.
 */
import { useState } from 'react';
import {
  Button,
  Note,
  Paragraph,
  Subheading,
  Checkbox,
  Stack,
  Flex,
  Badge,
  Spinner,
  Text,
} from '@contentful/f36-components';
import { CycleIcon } from '@contentful/f36-icons';
import { SidebarAppSDK } from '@contentful/app-sdk';
import { useSDK } from '@contentful/react-apps-toolkit';
import { css } from 'emotion';
import type { AppInstallationParameters } from '../types';

// ── Full taxonomy map — labels + scheme for display ───────────────────────────
const CONCEPTS: Array<{ id: string; label: string; scheme: string }> = [
  // Products
  { id: 'c-facebook-ads', label: 'Facebook Ads', scheme: 'Products' },
  { id: 'c-fb-feed-ads', label: 'Feed Ads (FB)', scheme: 'Products' },
  { id: 'c-fb-video-ads', label: 'Video Ads (FB)', scheme: 'Products' },
  { id: 'c-fb-carousel-ads', label: 'Carousel Ads (FB)', scheme: 'Products' },
  { id: 'c-instagram-ads', label: 'Instagram Ads', scheme: 'Products' },
  { id: 'c-ig-feed-ads', label: 'Feed Ads (IG)', scheme: 'Products' },
  { id: 'c-ig-reels-ads', label: 'Reels Ads', scheme: 'Products' },
  { id: 'c-ig-stories-ads', label: 'Stories Ads', scheme: 'Products' },
  { id: 'c-advantage-plus', label: 'Advantage+', scheme: 'Products' },
  { id: 'c-advantage-plus-shopping', label: 'Advantage+ Shopping', scheme: 'Products' },
  { id: 'c-advantage-plus-catalog', label: 'Advantage+ Catalog', scheme: 'Products' },
  { id: 'c-advantage-plus-audience', label: 'Advantage+ Audience', scheme: 'Products' },
  { id: 'c-meta-shops', label: 'Meta Shops', scheme: 'Products' },
  { id: 'c-messenger-ads', label: 'Messenger Ads', scheme: 'Products' },
  { id: 'c-threads-ads', label: 'Threads Ads', scheme: 'Products' },
  { id: 'c-audience-network', label: 'Audience Network', scheme: 'Products' },
  // Audience Segment
  { id: 'c-commercial', label: 'Commercial', scheme: 'Audience Segment' },
  { id: 'c-mid-market', label: 'Mid-Market', scheme: 'Audience Segment' },
  { id: 'c-smb', label: 'SMB', scheme: 'Audience Segment' },
  { id: 'c-enterprise', label: 'Enterprise', scheme: 'Audience Segment' },
  // Topic / Use Case
  { id: 'c-audience-targeting', label: 'Audience Targeting', scheme: 'Topic / Use Case' },
  { id: 'c-conversion-optimization', label: 'Conversion Optimization', scheme: 'Topic / Use Case' },
  { id: 'c-brand-awareness', label: 'Brand Awareness', scheme: 'Topic / Use Case' },
  { id: 'c-retargeting', label: 'Retargeting', scheme: 'Topic / Use Case' },
  { id: 'c-creative-optimization', label: 'Creative Optimization', scheme: 'Topic / Use Case' },
  { id: 'c-measurement-attribution', label: 'Measurement & Attribution', scheme: 'Topic / Use Case' },
  { id: 'c-roi-budget', label: 'ROI & Budget Optimization', scheme: 'Topic / Use Case' },
  { id: 'c-ab-testing', label: 'A/B Testing', scheme: 'Topic / Use Case' },
  { id: 'c-personalization', label: 'Personalization', scheme: 'Topic / Use Case' },
  // Content Format
  { id: 'c-overview-deck', label: 'Overview Deck', scheme: 'Content Format' },
  { id: 'c-case-study', label: 'Case Study', scheme: 'Content Format' },
  { id: 'c-product-detail', label: 'Product Detail', scheme: 'Content Format' },
  { id: 'c-use-case', label: 'Use Case', scheme: 'Content Format' },
  { id: 'c-how-to', label: 'How-To / Tutorial', scheme: 'Content Format' },
  { id: 'c-statistics-data', label: 'Statistics & Data', scheme: 'Content Format' },
  { id: 'c-battle-card', label: 'Battle Card', scheme: 'Content Format' },
  // Region
  { id: 'c-north-america', label: 'North America', scheme: 'Region' },
  { id: 'c-emea', label: 'EMEA', scheme: 'Region' },
  { id: 'c-apac', label: 'APAC', scheme: 'Region' },
  { id: 'c-latam', label: 'LATAM', scheme: 'Region' },
  // Team
  { id: 'c-commercial-sales', label: 'Commercial Sales', scheme: 'Team' },
  { id: 'c-mid-market-sales', label: 'Mid-Market Sales', scheme: 'Team' },
  { id: 'c-partner-marketing', label: 'Partner Marketing', scheme: 'Team' },
  { id: 'c-field-marketing', label: 'Field Marketing', scheme: 'Team' },
];

const CONCEPT_BY_ID = new Map(CONCEPTS.map((c) => [c.id, c]));

const SCHEME_COLORS: Record<string, 'primary' | 'positive' | 'warning' | 'secondary' | 'negative'> = {
  'Products': 'primary',
  'Audience Segment': 'positive',
  'Topic / Use Case': 'warning',
  'Content Format': 'secondary',
  'Region': 'secondary',
  'Team': 'secondary',
};

// ── Extract text from a rich text document ────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractRichText(node: any): string {
  if (!node) return '';
  if (node.nodeType === 'text') return node.value ?? '';
  if (node.content) return node.content.map(extractRichText).join(' ');
  return '';
}

// ── Build entry summary for the AI prompt ────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildEntrySummary(entry: any): string {
  const fields = entry?.fields ?? {};
  const get = (field: string) => fields[field]?.['en-US'] ?? fields[field] ?? '';

  const title = get('title');
  const subtitle = get('subtitle');
  const slideType = get('slideType');
  const body = extractRichText(get('body'));
  const description = get('description'); // for slide deck

  return [
    title && `Title: ${title}`,
    subtitle && `Subtitle: ${subtitle}`,
    slideType && `Slide type: ${slideType}`,
    description && `Description: ${description}`,
    body && `Body text: ${body.slice(0, 800)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

// ── AI call (GPT-4o) ─────────────────────────────────────────────────────────
async function suggestConceptsWithAI(
  entrySummary: string,
  apiKey: string
): Promise<string[]> {
  const conceptList = CONCEPTS.map((c) => `- ${c.id}: "${c.label}" (${c.scheme})`).join('\n');

  const systemPrompt = `You are a taxonomy specialist for Meta's advertising content library.
Your job is to analyze slide content and assign the most relevant taxonomy concepts from the Meta concept library.
Be precise — only suggest concepts that are genuinely reflected in the content.
Return ONLY a JSON array of concept IDs, like: ["c-facebook-ads", "c-mid-market"]
Return at most 8 concepts. Include at least one from each relevant scheme.`;

  const userPrompt = `Here is the content of a Contentful entry:

${entrySummary}

Here are the available taxonomy concepts:
${conceptList}

Which concepts apply to this content? Return only the JSON array of concept IDs.`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenAI API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content ?? '{}';
  // GPT may return {"concepts": [...]} or just [...]
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Could not parse AI response as JSON');
  }

  const ids: string[] = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as Record<string, unknown>)?.concepts)
      ? ((parsed as Record<string, unknown>).concepts as string[])
      : [];

  // Filter to valid concept IDs only
  return ids.filter((id) => CONCEPT_BY_ID.has(id));
}

// ── Current concepts on the entry ────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getCurrentConceptIds(entry: any): string[] {
  return (entry?.metadata?.concepts ?? []).map((c: any) => c.sys?.id as string).filter(Boolean);
}

// ── Sidebar component ─────────────────────────────────────────────────────────
const Sidebar = () => {
  const sdk = useSDK<SidebarAppSDK>();
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  const contentType = sdk.ids.contentType; // 'slide' | 'slideDeck'

  const handleSuggest = async () => {
    const params = await sdk.app.getParameters<AppInstallationParameters>();
    const apiKey = params?.openAiApiKey;

    if (!apiKey) {
      setStatus('error');
      setErrorMsg(
        'No OpenAI API key configured. Go to App Configuration → "OpenAI API Key" to add one.'
      );
      return;
    }

    setStatus('loading');
    setApplied(false);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const entry = sdk.entry as any;
      const summary = buildEntrySummary(entry);
      const conceptIds = await suggestConceptsWithAI(summary, apiKey);

      setSuggestions(conceptIds);
      setSelected(new Set(conceptIds));
      setStatus('done');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const toggleConcept = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleApply = async () => {
    if (selected.size === 0) return;
    setApplying(true);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const entry = sdk.entry as any;
      const existingIds = new Set(getCurrentConceptIds(entry));

      // Merge: keep existing, add new selections
      const merged = Array.from(new Set([...existingIds, ...selected]));

      // Use the CMA to update metadata.concepts
      const cma = sdk.cma;
      const currentEntry = await cma.entry.get({ entryId: sdk.ids.entry });

      currentEntry.metadata = currentEntry.metadata ?? {};
      currentEntry.metadata.concepts = merged.map((id) => ({
        sys: { type: 'Link', linkType: 'TaxonomyConcept', id },
      }));
      currentEntry.metadata.tags = currentEntry.metadata.tags ?? [];

      await cma.entry.update({ entryId: sdk.ids.entry }, currentEntry);

      setApplied(true);
      sdk.notifier.success(
        `Applied ${selected.size} taxonomy concept${selected.size === 1 ? '' : 's'} — save the entry to publish the changes.`
      );
    } catch (err) {
      sdk.notifier.error(
        `Failed to apply concepts: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setApplying(false);
    }
  };

  // Group suggestions by scheme for display
  const grouped = suggestions.reduce<Record<string, string[]>>((acc, id) => {
    const concept = CONCEPT_BY_ID.get(id);
    if (!concept) return acc;
    (acc[concept.scheme] ??= []).push(id);
    return acc;
  }, {});

  return (
    <Stack flexDirection="column" spacing="spacingS" className={css({ padding: '4px 0' })}>
      <div>
        <Subheading marginBottom="spacingXs">AI Taxonomy Suggester</Subheading>
        <Paragraph fontColor="gray600" marginBottom="spacingS">
          Analyzes this {contentType === 'slideDeck' ? 'slide deck' : 'slide'}'s content with GPT-4o
          and recommends concepts from the Meta taxonomy.
        </Paragraph>

        <Button
          variant="primary"
          startIcon={<CycleIcon />}
          isLoading={status === 'loading'}
          isDisabled={status === 'loading'}
          onClick={handleSuggest}
          isFullWidth
        >
          {status === 'loading' ? 'Analyzing…' : '✨ Suggest Taxonomy'}
        </Button>
      </div>

      {status === 'error' && (
        <Note variant="negative">
          {errorMsg}
        </Note>
      )}

      {status === 'loading' && (
        <Flex alignItems="center" gap="spacingXs">
          <Spinner size="small" />
          <Text fontColor="gray600" fontSize="fontSizeS">
            Calling GPT-4o…
          </Text>
        </Flex>
      )}

      {status === 'done' && suggestions.length === 0 && (
        <Note variant="warning">
          No matching concepts found. Try adding more content to the slide.
        </Note>
      )}

      {status === 'done' && suggestions.length > 0 && (
        <>
          <hr className={css({ border: 'none', borderTop: '1px solid #e0e0e0', margin: '4px 0' })} />

          <div>
            <Flex justifyContent="space-between" alignItems="center" marginBottom="spacingXs">
              <Text fontWeight="fontWeightMedium" fontSize="fontSizeS">
                {suggestions.length} concept{suggestions.length === 1 ? '' : 's'} suggested
              </Text>
              <Text fontColor="gray500" fontSize="fontSizeS">
                {selected.size} selected
              </Text>
            </Flex>

            <Stack flexDirection="column" spacing="spacingXs">
              {Object.entries(grouped).map(([scheme, ids]) => (
                <div key={scheme} className={css({ marginBottom: '8px' })}>
                  <Badge
                    variant={SCHEME_COLORS[scheme] ?? 'secondary'}
                    className={css({ marginBottom: '6px', fontSize: '10px' })}
                  >
                    {scheme}
                  </Badge>
                  <Stack flexDirection="column" spacing="spacing2Xs">
                    {ids.map((id) => {
                      const concept = CONCEPT_BY_ID.get(id);
                      if (!concept) return null;
                      return (
                        <Checkbox
                          key={id}
                          isChecked={selected.has(id)}
                          onChange={() => toggleConcept(id)}
                        >
                          <Text fontSize="fontSizeS">{concept.label}</Text>
                        </Checkbox>
                      );
                    })}
                  </Stack>
                </div>
              ))}
            </Stack>
          </div>

          <Button
            variant="positive"
            isLoading={applying}
            isDisabled={applying || selected.size === 0 || applied}
            onClick={handleApply}
            isFullWidth
          >
            {applied
              ? '✓ Applied — save to publish'
              : `Apply ${selected.size} concept${selected.size === 1 ? '' : 's'}`}
          </Button>

          {applied && (
            <Note variant="positive">
              Concepts merged into this entry's taxonomy. Click{' '}
              <strong>Save &amp; Publish</strong> to make them discoverable.
            </Note>
          )}
        </>
      )}
    </Stack>
  );
};

export default Sidebar;
