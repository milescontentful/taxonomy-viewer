export interface AppInstallationParameters {
  deliveryToken?: string;
}

export interface ConceptSchemeNode {
  id: string;
  label: string;
  uri?: string;
}

export interface ConceptNode {
  id: string;
  label: string;
  schemeId: string;
  broader?: string[];
  narrower?: string[];
}

export interface EntryNode {
  id: string;
  label: string;
  contentTypeId: string;
  conceptIds: string[];
}

export type GraphNodeType = 'scheme' | 'concept' | 'entry';

export interface GraphNode {
  id: string;
  label: string;
  type: GraphNodeType;
  schemeId?: string;
  color?: string;
  conceptIds?: string[];
  contentTypeId?: string;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
  __bckgDimensions?: [number, number];
}

export interface GraphLink {
  source: string;
  target: string;
  type: 'membership' | 'hierarchy' | 'tagging';
}

export interface TaxonomyGraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}
