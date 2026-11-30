import BrandMark from "./BrandMark";
import NetworkControls from "./NetworkControls";
import ExportPanel from "./ExportPanel";

import type { ExportFormat } from "../services/api";

export type ApiStatus =
  | "checking"
  | "connected"
  | "disconnected";

interface HeaderProps {
  apiStatus: ApiStatus;

  instances: string[];
  selectedInstance: string;
  expanded: boolean;
  onInstanceChange: (instance: string) => void;
  onExpandedChange: (expanded: boolean) => void;
  controlsDisabled: boolean;

  exportingFormat: ExportFormat | null;
  exportDisabled: boolean;
  onExport: (format: ExportFormat) => void;
}

const STATUS_LABELS: Record<ApiStatus, string> = {
  checking: "verificando",
  connected: "conectada",
  disconnected: "sin conexión",
};

export default function Header({
  apiStatus,
  instances,
  selectedInstance,
  expanded,
  onInstanceChange,
  onExpandedChange,
  controlsDisabled,
  exportingFormat,
  exportDisabled,
  onExport,
}: HeaderProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <BrandMark size={28} />

        <div className="brand-text">
          <span className="brand-name">AQUANET</span>
          <span className="brand-sub">
            Análisis de redes de agua
          </span>
        </div>
      </div>

      <span className="topbar-divider" aria-hidden="true" />

      <NetworkControls
        instances={instances}
        selectedInstance={selectedInstance}
        expanded={expanded}
        onInstanceChange={onInstanceChange}
        onExpandedChange={onExpandedChange}
        disabled={controlsDisabled}
      />

      <span className="topbar-spacer" />

      <ExportPanel
        loadingFormat={exportingFormat}
        disabled={exportDisabled}
        onDownload={onExport}
      />

      <div
        className={`api-status is-${apiStatus}`}
        role="status"
        aria-live="polite"
        title="Estado de la conexión con el backend (FastAPI)"
      >
        <span className="api-dot" aria-hidden="true" />
        <span>
          API <span className="api-label">{STATUS_LABELS[apiStatus]}</span>
        </span>
      </div>
    </header>
  );
}
