import type {
  ExportFormat,
} from "../services/api";

interface ExportPanelProps {
  instance: string;
  expanded: boolean;
  loadingFormat: ExportFormat | null;
  error: string | null;
  onDownload: (format: ExportFormat) => void;
}

const OPTIONS: {
  format: ExportFormat;
  title: string;
  description: string;
  extension: string;
}[] = [
  {
    format: "pdf",
    title: "Reporte técnico",
    description:
      "Informe con tablas, resultados y validaciones de la red.",
    extension: "PDF",
  },
  {
    format: "csv",
    title: "Datos tabulares",
    description:
      "Nodos, tuberías, sectores, flujos y recorridos.",
    extension: "CSV",
  },
  {
    format: "json",
    title: "Datos completos",
    description:
      "Geometría y resultados estructurados para reutilización.",
    extension: "JSON",
  },
];

export default function ExportPanel({
  instance,
  expanded,
  loadingFormat,
  error,
  onDownload,
}: ExportPanelProps) {
  return (
    <section className="export-panel">
      <div className="export-header">
        <div>
          <h2>Exportar resultados</h2>
          <p>
            Descarga los resultados de {instance} en su versión{" "}
            {expanded ? "expandida" : "original"}.
          </p>
        </div>

        <span className="export-context">
          {instance} · {expanded ? "Expandida" : "Original"}
        </span>
      </div>

      <div className="export-options">
        {OPTIONS.map((option) => {
          const isLoading = loadingFormat === option.format;

          return (
            <article
              className="export-card"
              key={option.format}
            >
              <div>
                <span
                  className={`export-extension ${option.format}`}
                >
                  {option.extension}
                </span>

                <h3>{option.title}</h3>
                <p>{option.description}</p>
              </div>

              <button
                type="button"
                disabled={loadingFormat !== null}
                onClick={() => onDownload(option.format)}
              >
                {isLoading ? "Generando..." : "Descargar"}
              </button>
            </article>
          );
        })}
      </div>

      {error && (
        <p className="export-error" role="alert">
          {error}
        </p>
      )}

      <p className="export-note">
        La imagen PNG se descarga desde el visualizador y conserva
        la vista y el modo de análisis actuales.
      </p>
    </section>
  );
}