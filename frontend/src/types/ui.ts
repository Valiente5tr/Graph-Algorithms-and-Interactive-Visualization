export type AnalysisTab =
  | "sectors"
  | "freshness"
  | "flow"
  | "sampling"
  | "offices";

export interface PipeReference {
  u: number;
  v: number;
}

export interface FocusRequest {
  nodeId: number;
  token: number;
}