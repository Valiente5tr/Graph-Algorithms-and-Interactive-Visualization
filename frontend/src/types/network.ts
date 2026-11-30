export interface NetworkNode {
  id: number;
  x: number;
  y: number;
  is_source: boolean;
  is_office: boolean;
  is_new: boolean;
}

export interface NetworkEdge {
  source: number;
  target: number;
  length: number;
  capacity: number;
}

export interface NetworkResponse {
  instance: string;
  expanded: boolean;
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  sources: number[];
  offices: number[];
  new_nodes: number[];
  counts: {
    nodes: number;
    edges: number;
    sources: number;
    offices: number;
  };
}

export interface InstancesResponse {
  instances: string[];
  total: number;
}