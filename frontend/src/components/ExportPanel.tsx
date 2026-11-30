import {
  Braces,
  FileSpreadsheet,
  FileText,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";

import type { ExportFormat } from "../services/api";

interface ExportPanelProps {
  loadingFormat: ExportFormat | null;
  disabled?: boolean;
  onDownload: (format: ExportFormat) => void;
}

const OPTIONS: {
  format: ExportFormat;
  label: string;
  title: string;
  icon: LucideIcon;
}[] = [
  {
    format: "pdf",
    label: "PDF",
    title: "Reporte técnico con tablas, resultados y validaciones",
    icon: FileText,
  },
  {
    format: "csv",
    label: "CSV",
    title: "Nodos, tuberías, sectores, flujos y recorridos en tablas",
    icon: FileSpreadsheet,
  },
  {
    format: "json",
    label: "JSON",
    title: "Geometría y resultados completos en formato estructurado",
    icon: Braces,
  },
];

export default function ExportPanel({
  loadingFormat,
  disabled = false,
  onDownload,
}: ExportPanelProps) {
  return (
    <div className="topbar-field export-group">
      <span className="field-label">Exportar</span>

      <div className="button-group">
        {OPTIONS.map((option) => {
          const loading = loadingFormat === option.format;
          const Icon = loading ? LoaderCircle : option.icon;

          return (
            <button
              key={option.format}
              type="button"
              className="tool-button"
              title={option.title}
              disabled={disabled || loadingFormat !== null}
              onClick={() => onDownload(option.format)}
              aria-busy={loading}
            >
              <Icon
                size={15}
                strokeWidth={1.75}
                className={loading ? "spin" : undefined}
                aria-hidden="true"
              />
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
