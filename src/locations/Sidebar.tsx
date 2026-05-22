import { useState, useEffect } from 'react';
import {
  Box,
  Flex,
  Subheading,
  Text,
  Spinner,
  Note,
  Badge,
  Stack,
} from '@contentful/f36-components';
import { SidebarAppSDK } from '@contentful/app-sdk';
import { useSDK } from '@contentful/react-apps-toolkit';
import { css } from 'emotion';
import type { AppInstallationParameters } from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

const styles = {
  container: css({ padding: '12px' }),
  conceptRow: css({
    padding: '6px 8px',
    borderRadius: '4px',
    backgroundColor: '#F7F9FA',
    marginBottom: '6px',
  }),
};

interface ConceptDisplay {
  id: string;
  label: string;
  schemeLabel?: string;
  schemeColor?: string;
}

const SCHEME_PALETTE = [
  '#0082FB', '#00A9A5', '#E85D4A', '#F7C948', '#9B51E0',
  '#00C853', '#FF6B35', '#0D47A1', '#AD1457', '#558B2F',
];

const Sidebar = () => {
  const sdk = useSDK<SidebarAppSDK>();
  const [concepts, setConcepts] = useState<ConceptDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    sdk.window.startAutoResizer();
    return () => sdk.window.stopAutoResizer();
  }, [sdk]);

  useEffect(() => {
    const loadConcepts = async () => {
      setLoading(true);
      setError(null);
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const entry = sdk.entry as any;
        const conceptLinks: AnyRecord[] = entry?.metadata?.concepts ?? [];

        if (conceptLinks.length === 0) {
          setConcepts([]);
          setLoading(false);
          return;
        }

        const conceptIds = conceptLinks
          .map((c: AnyRecord) => c.sys?.id as string)
          .filter(Boolean);

        // Fetch concept details via CMA
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const cma = sdk.cma as any;

        // Fetch all concepts from the org to resolve labels
        const conceptsRes = await cma.concept.getMany({ query: { limit: 1000 } });
        const allConcepts: AnyRecord[] = conceptsRes.items ?? [];
        const conceptMap = new Map<string, AnyRecord>(
          allConcepts.map((c: AnyRecord) => [c.sys.id, c])
        );

        // Fetch concept schemes to resolve scheme labels + colors
        const schemesRes = await cma.conceptScheme.getMany({});
        const allSchemes: AnyRecord[] = schemesRes.items ?? [];
        const schemeMap = new Map<string, AnyRecord>(
          allSchemes.map((s: AnyRecord) => [s.sys.id, s])
        );
        const schemeColorMap = new Map<string, string>(
          allSchemes.map((s: AnyRecord, i: number) => [
            s.sys.id,
            SCHEME_PALETTE[i % SCHEME_PALETTE.length],
          ])
        );

        const resolved: ConceptDisplay[] = conceptIds.map((id) => {
          const concept = conceptMap.get(id);
          const schemeId: string = concept?.sys?.scheme?.sys?.id ?? '';
          const scheme = schemeMap.get(schemeId);

          const label: string =
            concept?.prefLabel?.['en-US'] ??
            concept?.prefLabel?.[Object.keys(concept?.prefLabel ?? {})[0]] ??
            id;

          const schemeLabel: string =
            scheme?.prefLabel?.['en-US'] ??
            scheme?.prefLabel?.[Object.keys(scheme?.prefLabel ?? {})[0]] ??
            '';

          return {
            id,
            label,
            schemeLabel,
            schemeColor: schemeColorMap.get(schemeId),
          };
        });

        // Sort by scheme then label
        resolved.sort((a, b) => {
          const schemeDiff = (a.schemeLabel ?? '').localeCompare(b.schemeLabel ?? '');
          return schemeDiff !== 0 ? schemeDiff : a.label.localeCompare(b.label);
        });

        setConcepts(resolved);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load taxonomy concepts.');
      } finally {
        setLoading(false);
      }
    };

    loadConcepts();
  }, [sdk]);

  if (loading) {
    return (
      <Flex alignItems="center" justifyContent="center" style={{ padding: '16px' }}>
        <Spinner size="small" />
      </Flex>
    );
  }

  if (error) {
    return (
      <Box className={styles.container}>
        <Note variant="negative">{error}</Note>
      </Box>
    );
  }

  if (concepts.length === 0) {
    return (
      <Box className={styles.container}>
        <Note variant="neutral">
          No taxonomy concepts are tagged on this entry. Tag concepts via the entry's metadata
          panel to see them here.
        </Note>
      </Box>
    );
  }

  // Group by scheme
  const grouped: Record<string, ConceptDisplay[]> = {};
  concepts.forEach((c) => {
    const key = c.schemeLabel || 'Unassigned';
    (grouped[key] ??= []).push(c);
  });

  return (
    <Box className={styles.container}>
      <Subheading marginBottom="spacingS">Tagged Concepts</Subheading>
      <Stack flexDirection="column" spacing="spacingS">
        {Object.entries(grouped).map(([scheme, items]) => (
          <Box key={scheme}>
            <Text
              fontSize="fontSizeS"
              fontWeight="fontWeightMedium"
              fontColor="gray500"
              marginBottom="spacingXs"
              as="p"
            >
              {scheme}
            </Text>
            {items.map((c) => (
              <Box key={c.id} className={styles.conceptRow}>
                <Flex alignItems="center" gap="spacingXs">
                  {c.schemeColor && (
                    <Box
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: c.schemeColor,
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <Text fontSize="fontSizeS">{c.label}</Text>
                </Flex>
              </Box>
            ))}
          </Box>
        ))}
      </Stack>
      <Box marginTop="spacingS">
        <Badge variant="secondary">{concepts.length} concept{concepts.length !== 1 ? 's' : ''}</Badge>
      </Box>
    </Box>
  );
};

export default Sidebar;
