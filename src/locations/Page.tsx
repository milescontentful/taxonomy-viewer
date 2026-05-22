import { useState, useEffect, useCallback, useRef } from 'react';
import { PageAppSDK } from '@contentful/app-sdk';
import { useSDK } from '@contentful/react-apps-toolkit';
import {
  Box,
  Flex,
  Heading,
  Subheading,
  Text,
  Paragraph,
  Spinner,
  Note,
  Badge,
  Button,
  TextInput,
  Select,
  FormControl,
  Card,
  Stack,
} from '@contentful/f36-components';
import { SearchIcon, CloseIcon } from '@contentful/f36-icons';
import { css } from 'emotion';
import { createClient } from 'contentful';
import ForceGraph2D from 'react-force-graph-2d';
import type {
  AppInstallationParameters,
  TaxonomyGraphData,
  GraphNode,
  GraphLink,
} from '../types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

const SCHEME_PALETTE = [
  '#0082FB', '#00A9A5', '#E85D4A', '#F7C948', '#9B51E0',
  '#00C853', '#FF6B35', '#0D47A1', '#AD1457', '#558B2F',
];

const styles = {
  container: css({
    display: 'flex',
    height: '100vh',
    overflow: 'hidden',
    backgroundColor: '#F7F9FA',
  }),
  sidebar: css({
    width: '280px',
    minWidth: '280px',
    borderRight: '1px solid #CFD9E0',
    backgroundColor: '#FFFFFF',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  }),
  sidebarHeader: css({
    padding: '16px',
    borderBottom: '1px solid #CFD9E0',
  }),
  sidebarBody: css({
    flex: 1,
    overflowY: 'auto',
    padding: '12px',
  }),
  graphArea: css({
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  }),
  detailPanel: css({
    position: 'absolute',
    top: '12px',
    right: '12px',
    width: '280px',
    zIndex: 10,
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    borderRadius: '6px',
    overflow: 'hidden',
  }),
  legendItem: css({
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '4px 0',
    cursor: 'pointer',
    borderRadius: '4px',
    '&:hover': { backgroundColor: '#F7F9FA' },
  }),
  legendDot: css({
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    flexShrink: 0,
  }),
  zoomControls: css({
    position: 'absolute',
    bottom: '16px',
    left: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    zIndex: 10,
  }),
  statsBar: css({
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    padding: '8px 12px',
    borderBottom: '1px solid #CFD9E0',
  }),
};

// ── Data fetching ─────────────────────────────────────────────────────────────

async function fetchTaxonomyGraph(
  sdk: PageAppSDK,
  deliveryToken: string,
  spaceFilterEnabled: boolean
): Promise<TaxonomyGraphData> {
  const spaceId = sdk.ids.space;
  const environmentId = sdk.ids.environment;

  // Fetch concept schemes via CMA (org-level)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cma = sdk.cma as any;
  const schemesRes = await cma.conceptScheme.getMany({});
  const schemes: AnyRecord[] = schemesRes.items ?? [];

  // Fetch concepts via CMA (org-level)
  const conceptsRes = await cma.concept.getMany({ query: { limit: 1000 } });
  const concepts: AnyRecord[] = conceptsRes.items ?? [];

  // Assign colors to schemes
  const schemeColorMap: Record<string, string> = {};
  schemes.forEach((s, i) => {
    schemeColorMap[s.sys.id] = SCHEME_PALETTE[i % SCHEME_PALETTE.length];
  });

  // Map concepts to their scheme
  const conceptSchemeMap: Record<string, string> = {};
  concepts.forEach((c) => {
    const schemeId: string = c.sys?.scheme?.sys?.id ?? '';
    if (schemeId) conceptSchemeMap[c.sys.id] = schemeId;
  });

  // Fetch entries with taxonomy metadata via CDA
  let taggedEntries: AnyRecord[] = [];
  try {
    const cdaClient = createClient({
      space: spaceId,
      environment: environmentId,
      accessToken: deliveryToken,
    });
    let skip = 0;
    const limit = 200;
    while (true) {
      const res = await cdaClient.getEntries({ limit, skip, 'metadata.concepts[exists]': true });
      taggedEntries = taggedEntries.concat(res.items as AnyRecord[]);
      if (taggedEntries.length >= res.total || res.items.length < limit) break;
      skip += limit;
    }
  } catch {
    // CDA fetch failed — graph will show taxonomy only, without entry nodes
  }

  // Optionally filter to concepts used in this space
  const spaceConceptIds = new Set<string>();
  if (spaceFilterEnabled) {
    taggedEntries.forEach((entry) => {
      (entry.metadata?.concepts ?? []).forEach((c: AnyRecord) => {
        if (c.sys?.id) spaceConceptIds.add(c.sys.id);
      });
    });
  }

  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];

  // Scheme nodes
  schemes.forEach((s) => {
    const label: string =
      s.prefLabel?.['en-US'] ??
      s.prefLabel?.[Object.keys(s.prefLabel ?? {})[0]] ??
      s.sys.id;
    nodes.push({
      id: `scheme:${s.sys.id}`,
      label,
      type: 'scheme',
      color: schemeColorMap[s.sys.id] ?? '#888',
    });
  });

  // Concept nodes + membership links
  concepts.forEach((c) => {
    const schemeId: string = conceptSchemeMap[c.sys.id] ?? '';
    if (spaceFilterEnabled && !spaceConceptIds.has(c.sys.id)) return;

    const label: string =
      c.prefLabel?.['en-US'] ??
      c.prefLabel?.[Object.keys(c.prefLabel ?? {})[0]] ??
      c.sys.id;

    nodes.push({
      id: `concept:${c.sys.id}`,
      label,
      type: 'concept',
      schemeId,
      color: schemeColorMap[schemeId] ?? '#888',
    });

    if (schemeId) {
      links.push({
        source: `scheme:${schemeId}`,
        target: `concept:${c.sys.id}`,
        type: 'membership',
      });
    }

    // Broader/narrower hierarchy links
    (c.broader ?? []).forEach((b: AnyRecord) => {
      links.push({
        source: `concept:${b.sys.id}`,
        target: `concept:${c.sys.id}`,
        type: 'hierarchy',
      });
    });
  });

  // Entry nodes + tagging links
  taggedEntries.forEach((entry) => {
    const entryConceptIds: string[] = (entry.metadata?.concepts ?? [])
      .map((c: AnyRecord) => c.sys?.id as string)
      .filter(Boolean);

    if (entryConceptIds.length === 0) return;
    if (spaceFilterEnabled) {
      const hasMatchingConcept = entryConceptIds.some((id) => spaceConceptIds.has(id));
      if (!hasMatchingConcept) return;
    }

    const contentTypeId: string = entry.sys?.contentType?.sys?.id ?? '';
    const locale = Object.keys(entry.fields?.title ?? {})[0] ?? 'en-US';
    const title: string = entry.fields?.title?.[locale] ?? entry.fields?.name?.[locale] ?? entry.sys.id;

    nodes.push({
      id: `entry:${entry.sys.id}`,
      label: title,
      type: 'entry',
      contentTypeId,
      conceptIds: entryConceptIds,
      color: '#8E9196',
    });

    entryConceptIds.forEach((conceptId) => {
      links.push({
        source: `concept:${conceptId}`,
        target: `entry:${entry.sys.id}`,
        type: 'tagging',
      });
    });
  });

  return { nodes, links };
}

// ── Node rendering ────────────────────────────────────────────────────────────

function drawNode(node: GraphNode, ctx: CanvasRenderingContext2D, globalScale: number) {
  const label = node.label;
  const x = node.x ?? 0;
  const y = node.y ?? 0;
  const color = node.color ?? '#888';

  if (node.type === 'scheme') {
    const r = 18 / globalScale;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2 / globalScale;
    ctx.stroke();
  } else if (node.type === 'concept') {
    const r = 8 / globalScale;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    const r = 4 / globalScale;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = '#C3C8CC';
    ctx.fill();
  }

  // Labels only at close zoom
  if (globalScale >= 1.4 || node.type === 'scheme') {
    const fontSize = node.type === 'scheme' ? 12 / globalScale : 9 / globalScale;
    ctx.font = `${node.type === 'scheme' ? '600 ' : ''}${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = node.type === 'scheme' ? '#172B4D' : '#42526E';
    const offsetY = node.type === 'scheme' ? 26 / globalScale : 14 / globalScale;
    ctx.fillText(label.length > 22 ? label.slice(0, 20) + '…' : label, x, y + offsetY);
  }

  // Store bounding dims for pointer detection
  node.__bckgDimensions = [20 / globalScale, 20 / globalScale];
}

// ── Main Page component ───────────────────────────────────────────────────────

const Page = () => {
  const sdk = useSDK<PageAppSDK>();
  const graphRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fgRef = useRef<any>(null);

  const [graphData, setGraphData] = useState<TaxonomyGraphData>({ nodes: [], links: [] });
  const [filteredData, setFilteredData] = useState<TaxonomyGraphData>({ nodes: [], links: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'scheme' | 'concept' | 'entry'>('all');
  const [spaceFilter, setSpaceFilter] = useState(false);
  const [highlightSchemeId, setHighlightSchemeId] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  const schemeNodes = graphData.nodes.filter((n) => n.type === 'scheme');

  const loadGraph = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = await sdk.app.getParameters<AppInstallationParameters>();
      const token = params?.deliveryToken ?? '';
      if (!token) {
        setError('No Content Delivery API token configured. Go to App Configuration to add one.');
        setLoading(false);
        return;
      }
      const data = await fetchTaxonomyGraph(sdk, token, spaceFilter);
      setGraphData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load taxonomy data.');
    } finally {
      setLoading(false);
    }
  }, [sdk, spaceFilter]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  // Apply search + type filter
  useEffect(() => {
    const q = searchQuery.toLowerCase();
    const visibleNodes = graphData.nodes.filter((n) => {
      if (typeFilter !== 'all' && n.type !== typeFilter) return false;
      if (q && !n.label.toLowerCase().includes(q) && !n.id.toLowerCase().includes(q)) return false;
      if (highlightSchemeId) {
        if (n.type === 'scheme') return n.id === `scheme:${highlightSchemeId}`;
        if (n.type === 'concept') return n.schemeId === highlightSchemeId;
      }
      return true;
    });
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    const visibleLinks = graphData.links.filter(
      (l) =>
        visibleIds.has(typeof l.source === 'string' ? l.source : (l.source as GraphNode).id) &&
        visibleIds.has(typeof l.target === 'string' ? l.target : (l.target as GraphNode).id)
    );
    setFilteredData({ nodes: visibleNodes, links: visibleLinks });
  }, [graphData, searchQuery, typeFilter, highlightSchemeId]);

  // Track graph area dimensions
  useEffect(() => {
    const el = graphRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([entry]) => {
      setDimensions({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    obs.observe(el);
    setDimensions({ width: el.clientWidth, height: el.clientHeight });
    return () => obs.disconnect();
  }, []);

  const schemeCount = graphData.nodes.filter((n) => n.type === 'scheme').length;
  const conceptCount = graphData.nodes.filter((n) => n.type === 'concept').length;
  const entryCount = graphData.nodes.filter((n) => n.type === 'entry').length;

  return (
    <Box className={styles.container}>
      {/* ── Left sidebar ── */}
      <Box className={styles.sidebar}>
        <Box className={styles.sidebarHeader}>
          <Heading marginBottom="spacingXs">Taxonomy Map</Heading>
          <Paragraph marginBottom="none" style={{ fontSize: '13px', color: '#6B7280' }}>
            Force-directed graph of concepts and tagged entries
          </Paragraph>
        </Box>

        {/* Stats */}
        {!loading && !error && (
          <Box className={styles.statsBar}>
            <Badge variant="primary">{schemeCount} schemes</Badge>
            <Badge variant="secondary">{conceptCount} concepts</Badge>
            <Badge variant="featured">{entryCount} entries</Badge>
          </Box>
        )}

        <Box className={styles.sidebarBody}>
          {/* Search */}
          <FormControl marginBottom="spacingS">
            <TextInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search nodes…"
              aria-label="Search graph nodes"
            />
          </FormControl>

          {/* Type filter */}
          <FormControl marginBottom="spacingS">
            <FormControl.Label>Show</FormControl.Label>
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            >
              <Select.Option value="all">All node types</Select.Option>
              <Select.Option value="scheme">Schemes only</Select.Option>
              <Select.Option value="concept">Concepts only</Select.Option>
              <Select.Option value="entry">Entries only</Select.Option>
            </Select>
          </FormControl>

          {/* Space filter toggle */}
          <FormControl marginBottom="spacingM">
            <FormControl.Label>Scope</FormControl.Label>
            <Select
              value={spaceFilter ? 'space' : 'org'}
              onChange={(e) => setSpaceFilter(e.target.value === 'space')}
            >
              <Select.Option value="org">Full organization</Select.Option>
              <Select.Option value="space">This space only</Select.Option>
            </Select>
          </FormControl>

          {/* Scheme legend */}
          {schemeNodes.length > 0 && (
            <>
              <Text fontWeight="fontWeightMedium" marginBottom="spacingXs" as="p">
                Schemes
              </Text>
              {schemeNodes.map((s) => (
                <Box
                  key={s.id}
                  className={styles.legendItem}
                  onClick={() =>
                    setHighlightSchemeId((prev) => {
                      const rawId = s.id.replace('scheme:', '');
                      return prev === rawId ? null : rawId;
                    })
                  }
                  style={{
                    opacity: highlightSchemeId && s.id !== `scheme:${highlightSchemeId}` ? 0.4 : 1,
                    padding: '4px 6px',
                  }}
                >
                  <Box
                    className={styles.legendDot}
                    style={{ backgroundColor: s.color ?? '#888' }}
                  />
                  <Text fontSize="fontSizeS">{s.label}</Text>
                </Box>
              ))}
              {highlightSchemeId && (
                <Button
                  size="small"
                  variant="transparent"
                  startIcon={<CloseIcon />}
                  onClick={() => setHighlightSchemeId(null)}
                  style={{ marginTop: '8px' }}
                >
                  Clear highlight
                </Button>
              )}
            </>
          )}
        </Box>

        {/* Zoom controls */}
        <Box style={{ padding: '12px', borderTop: '1px solid #CFD9E0' }}>
          <Stack flexDirection="row" spacing="spacingXs">
            <Button
              size="small"
              variant="secondary"
              onClick={() => fgRef.current?.zoom(1.4, 300)}
            >
              +
            </Button>
            <Button
              size="small"
              variant="secondary"
              onClick={() => fgRef.current?.zoom(0.7, 300)}
            >
              −
            </Button>
            <Button
              size="small"
              variant="secondary"
              onClick={() => fgRef.current?.zoomToFit(400, 40)}
              style={{ flex: 1 }}
            >
              Fit all
            </Button>
          </Stack>
          <Button
            size="small"
            variant="secondary"
            isFullWidth
            style={{ marginTop: '8px' }}
            onClick={loadGraph}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {/* ── Graph canvas area ── */}
      <Box className={styles.graphArea} ref={graphRef}>
        {loading && (
          <Flex
            alignItems="center"
            justifyContent="center"
            style={{ height: '100%' }}
          >
            <Stack flexDirection="column" alignItems="center" spacing="spacingM">
              <Spinner size="large" />
              <Paragraph>Loading taxonomy graph…</Paragraph>
            </Stack>
          </Flex>
        )}

        {!loading && error && (
          <Flex
            alignItems="center"
            justifyContent="center"
            style={{ height: '100%', padding: '40px' }}
          >
            <Note variant="negative" style={{ maxWidth: '480px' }}>
              {error}
            </Note>
          </Flex>
        )}

        {!loading && !error && filteredData.nodes.length === 0 && (
          <Flex
            alignItems="center"
            justifyContent="center"
            style={{ height: '100%', padding: '40px' }}
          >
            <Note variant="neutral" style={{ maxWidth: '480px' }}>
              No nodes match the current filter. Try adjusting your search or scope.
            </Note>
          </Flex>
        )}

        {!loading && !error && filteredData.nodes.length > 0 && (
          <ForceGraph2D
            ref={fgRef}
            width={dimensions.width}
            height={dimensions.height}
            graphData={filteredData}
            nodeId="id"
            nodeLabel="label"
            nodeCanvasObject={(node, ctx, globalScale) =>
              drawNode(node as GraphNode, ctx, globalScale)
            }
            nodeCanvasObjectMode={() => 'replace'}
            linkColor={(link) => {
              const l = link as GraphLink;
              if (l.type === 'membership') return 'rgba(0,130,251,0.25)';
              if (l.type === 'hierarchy') return 'rgba(0,169,165,0.4)';
              return 'rgba(180,180,180,0.15)';
            }}
            linkWidth={(link) => {
              const l = link as GraphLink;
              return l.type === 'tagging' ? 0.5 : 1;
            }}
            onNodeClick={(node) => setSelectedNode(node as GraphNode)}
            onBackgroundClick={() => setSelectedNode(null)}
            cooldownTicks={120}
            d3AlphaDecay={0.02}
            d3VelocityDecay={0.3}
          />
        )}

        {/* ── Detail panel ── */}
        {selectedNode && (
          <Box className={styles.detailPanel}>
            <Card padding="default">
              <Flex justifyContent="space-between" alignItems="flex-start" marginBottom="spacingS">
                <Badge
                  variant={
                    selectedNode.type === 'scheme'
                      ? 'primary'
                      : selectedNode.type === 'concept'
                      ? 'secondary'
                      : 'featured'
                  }
                >
                  {selectedNode.type}
                </Badge>
                <Button
                  size="small"
                  variant="transparent"
                  startIcon={<CloseIcon />}
                  onClick={() => setSelectedNode(null)}
                  aria-label="Close detail panel"
                />
              </Flex>
              <Subheading marginBottom="spacingXs">{selectedNode.label}</Subheading>
              <Text fontSize="fontSizeS" fontColor="gray500" as="p">
                ID: {selectedNode.id.split(':')[1]}
              </Text>
              {selectedNode.type === 'entry' && selectedNode.contentTypeId && (
                <Text fontSize="fontSizeS" fontColor="gray500" as="p">
                  Content type: {selectedNode.contentTypeId}
                </Text>
              )}
              {selectedNode.type === 'entry' && selectedNode.conceptIds && (
                <Box marginTop="spacingS">
                  <Text fontSize="fontSizeS" fontWeight="fontWeightMedium" as="p">
                    Tagged concepts ({selectedNode.conceptIds.length})
                  </Text>
                </Box>
              )}
            </Card>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default Page;
