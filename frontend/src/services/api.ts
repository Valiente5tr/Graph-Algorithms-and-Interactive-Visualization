import type {
  InstancesResponse,
  NetworkResponse,
} from "../types/network";

import type {
  AnalysisResponse,
} from "../types/analysis";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export interface HealthResponse {
  status: string;
  service: string;
}

async function request<T>(
  endpoint: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    { signal },
  );

  if (!response.ok) {
    let message = `Error HTTP ${response.status}`;

    try {
      const data = await response.json();
      message = data.detail || message;
    } catch {
      // Se conserva el mensaje HTTP original.
    }

    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export function getHealth(
  signal?: AbortSignal,
): Promise<HealthResponse> {
  return request<HealthResponse>(
    "/api/health",
    signal,
  );
}

export function getInstances(
  signal?: AbortSignal,
): Promise<InstancesResponse> {
  return request<InstancesResponse>(
    "/api/instances",
    signal,
  );
}

export function getNetwork(
  instance: string,
  expanded: boolean,
  signal?: AbortSignal,
): Promise<NetworkResponse> {
  const params = new URLSearchParams({
    expanded: String(expanded),
  });

  return request<NetworkResponse>(
    `/api/instances/${encodeURIComponent(instance)}/network?${params}`,
    signal,
  );
}

export function getAnalysis(
  instance: string,
  expanded: boolean,
  signal?: AbortSignal,
): Promise<AnalysisResponse> {
  const params = new URLSearchParams({
    expanded: String(expanded),
  });

  return request<AnalysisResponse>(
    `/api/instances/${encodeURIComponent(instance)}/analysis?${params}`,
    signal,
  );
}

export type ExportFormat = "json" | "csv" | "pdf";

export async function downloadExport(
  instance: string,
  expanded: boolean,
  format: ExportFormat,
): Promise<void> {
  const params = new URLSearchParams({
    expanded: String(expanded),
  });

  const url =
    `${API_BASE_URL}/api/instances/` +
    `${encodeURIComponent(instance)}/export/${format}?${params}`;

  const response = await fetch(url);

  if (!response.ok) {
    let message = `No se pudo descargar el archivo (${response.status}).`;

    try {
      const data = await response.json();
      message = data.detail || message;
    } catch {
      // Conservamos el mensaje HTTP.
    }

    throw new Error(message);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  const etapa = expanded ? "expandida" : "original";
  const filename = `AQUANET_${instance}_${etapa}.${format}`;

  const anchor = document.createElement("a");

  anchor.href = objectUrl;
  anchor.download = filename;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(
    () => URL.revokeObjectURL(objectUrl),
    1000,
  );
}
