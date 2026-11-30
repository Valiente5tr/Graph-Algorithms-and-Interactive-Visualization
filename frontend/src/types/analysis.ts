export interface FreshnessResult {
  source: number;
  destination: number;
  distance: number;
}

export interface ClosedPipe {
  u: number;
  v: number;
}

export interface SectorizationResult {
  total_sectors: number;
  sectors: Record<string, number[]>;
  node_sources: Record<string, number>;
  closed_pipes: ClosedPipe[];
}

export interface PipeFlow {
  u: number;
  v: number;
  capacity: number;
  used: number;
  remaining: number;
  utilization_percent: number;
  net_flow: number;
  direction: string;
}

export interface FlowValidation {
  capacidad: boolean;
  conservacion: boolean;
  maximo_minimo_corte: boolean;
  balance_fuente: number;
  balance_destino: number;
  errores_capacidad: number;
  errores_conservacion: number;
}

export interface MaximumFlowResult {
  source: number;
  destination: number;
  destination_distance: number;
  sector_nodes: number[];
  maximum_flow: number;
  minimum_cut_capacity: number;
  augmentations: number;
  pipes: PipeFlow[];
  validation: FlowValidation;
}

export interface SamplingStep {
  from: number;
  to: number;
  length: number;
}

export interface RouteResult {
  office: number;
  nodes_to_sample: number[];
  steps: SamplingStep[];
  path: number[];
  total_length: number;
  unreachable_nodes: number[];
}

export interface OfficeCase {
  offices: number[];
  new_office_node: number;
  max_workload: number;
  total_distance: number;
  zones: Record<string, number[]>;
  routes: RouteResult[];
}

export interface OfficeCandidate {
  node: number;
  max_workload: number;
  total_distance: number;
}

export interface OfficeAnalysis {
  proposed: OfficeCase;
  best: OfficeCase;
  top_candidates: OfficeCandidate[];
}

export interface AnalysisResponse {
  instance: string;
  expanded: boolean;

  network: {
    nodes: number;
    edges: number;
    offices: number[];
  };

  sectorization: SectorizationResult;
  freshness: FreshnessResult[];
  maximum_flow: MaximumFlowResult[];
  sampling: RouteResult;
  office_analysis: OfficeAnalysis | null;
}